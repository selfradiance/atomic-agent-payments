L402 Atomic Payment Protocol (Phase 1)
This document outlines the technical specification for the "Atomic Payment for Information" protocol used in this service.

1. Overview
The protocol ensures that a buyer (Client) only receives the decryption key for a resource if and only if the seller (Server) receives payment. This is achieved by binding the Encryption Key to the Lightning Payment Preimage.

2. Agent Roles
Requesting Agent: initiates a request and pays for a service
Providing Agent: returns encrypted service output and a Lightning invoice
3. Security Invariant
Invariant: The lightning payment preimage revealed upon successful settlement is identical to the symmetric key required to decrypt the ciphertext. Therefore, decryption is impossible unless payment has settled. The symmetric key is never transmitted out-of-band, or stored in plain text.

4. High-Level Flow
Quote Request: Client asks for a specific resource.
Lock Creation: Server generates a random secret (Preimage R) and creates a Lightning Invoice with its hash H(R).
Encryption: Server encrypts the resource using R as the symmetric key.
Quote Response: Server sends the Invoice and the Encrypted Data to the Client.
Payment: Client pays the invoice via the Lightning Network.
Settlement & Reveal: upon settlement, the Lightning Network reveals R to the Client.
Decryption: Client uses R to decrypt the data.
5. Sequence Diagram
Lightning Network
Server
Client
Lightning Network
Server
Client
1. Generate Preimage R (32 bytes)
2. Calculate Hash H = SHA256(R)
3. Encrypt Data M with Key R
Client has EncryptedData
but needs Key R
Payment Confirmed
Key R obtained!
Decrypts Data M with R
GET /atomic/quote
{ Invoice(H), EncryptedData }
Pay Invoice(H)
HTLC Offer (H)
Settle (Reveal R)
Success (Preimage R)
6. Cryptographic Specifications
Preimage (Key)
Size: 32 bytes (256 bits)
Generation: Cryptographically secure random number generator (CSPRNG)
Encoding
Format: Hexadecimal string for transport (JSON), Buffer/Bytes for operations.
Encryption Algorithm
Algorithm: AES-256-GCM (Galois/Counter Mode)
Key: The 32-byte Preimage R.
IV (Initialization Vector): Random 12 bytes per message.
Auth Tag: 16 bytes (ensures integrity).
Payload Structure
The Server response includes:

json
{
  "invoice": "lnbc...",       // BOLT11 Payment Request
  "r_hash": "hex_string",     // SHA256(Preimage)
  "encrypted_data": "hex...", // AES Encrypted Ciphertext
  "iv": "hex...",             // Initialization Vector
  "auth_tag": "hex..."        // GCM Authentication Tag
}