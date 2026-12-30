//! Stateless P-256 admission evidence for the Tickets validator at +255.
//! The usher signs the transaction. The guest signs the ticket context and
//! the precise presentation time. Tickets reconstructs the expected claim
//! and requires the current validator's full code hash when admitting a guest.
#![allow(non_snake_case)]

use p256::ecdsa::{signature::hazmat::PrehashVerifier, Signature, VerifyingKey};

/// Accept one compressed public key followed by a canonical, low-S signature.
/// The claim carries its key hash and the 32-byte presentation digest.
fn valid(claim: &[u8], proof: &[u8]) -> bool {
    if claim.len() != 64
        || proof.len() != 97
        || !matches!(proof[0], 2 | 3)
        || psibase::sha256(&proof[..33]) != claim[..32]
    {
        return false;
    }
    let Ok(key) = VerifyingKey::from_sec1_bytes(&proof[..33]) else {
        return false;
    };
    let Ok(signature) = Signature::from_slice(&proof[33..]) else {
        return false;
    };
    signature.normalize_s().is_none() && key.verify_prehash(&claim[32..], &signature).is_ok()
}

// The verifier receives the same hash-named claim as Transact.
#[derive(Debug, Clone, psio::PsszPack, psio::PsszUnpack, psio::ToPsszSchema, psio::JsonText, psio::Serde)]
pub struct Claim {
    pub verifier: psibase::Checksum256,
    pub rawData: Vec<u8>,
}

#[psibase::service(name = "tickets+255")]
pub mod service {
    use crate::Claim;
    use psibase::*;

    /// Verify the holder's presentation independently of the usher's signature.
    #[action]
    fn verifySys(transactionHash: Checksum256, claim: Claim, proof: Vec<u8>) -> bool {
        let _ = transactionHash;
        crate::valid(&claim.rawData, &proof)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use p256::ecdsa::{signature::hazmat::PrehashSigner, SigningKey};

    #[test]
    fn accepts_only_matching_canonical_presentations() {
        let key = SigningKey::from_slice(&[31u8; 32]).unwrap();
        let message = [4u8; 32];
        let signature: Signature = key.sign_prehash(&message).unwrap();
        let signature = signature.normalize_s().unwrap_or(signature);
        let mut proof = key.verifying_key().to_encoded_point(true).as_bytes().to_vec();
        let mut claim = [psibase::sha256(&proof), message].concat();
        proof.extend_from_slice(&signature.to_bytes());
        assert!(valid(&claim, &proof));
        for n in [0, 1, 33, 64, 96] {
            assert!(!valid(&claim, &proof[..n]));
        }
        assert!(!valid(&claim[..63], &proof));
        proof.push(0);
        assert!(!valid(&claim, &proof));
        proof.pop();
        claim[40] ^= 1;
        assert!(!valid(&claim, &proof));
        claim[40] ^= 1;
        proof[52] ^= 1;
        assert!(!valid(&claim, &proof));
        proof[52] ^= 1;
        proof[0] = 4;
        claim[..32].copy_from_slice(&psibase::sha256(&proof[..33]));
        assert!(!valid(&claim, &proof));
    }
}
