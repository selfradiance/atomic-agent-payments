Stage 2: Real Lightning Mapping
This document explains how we transition from the Mock Lightning simulator to a Real Lightning Network backend while strictly preserving the Security Invariant ("Payment is the Key").

1. Overview
In Phase 1 (Mock), our lightning-mock.js did everything: it created the invoice and held the key. In Phase 2 (Real), we separate these concerns.

The Providing Agent (Server): Generates the Key (Preimage) and encrypts the data.
The Lightning Node: Enforces the lock. It takes the Lock (Hash) from the Server but does not know the Key until the moment of settlement.
2. Why the Server Generates the Preimage
To guarantee atomic delivery, the Encrypted Data must be locked by the same key that unlocks the Payment.

If we let the Lightning Node generate the invoice normally, it would create a random key that our Server doesn't know. Our Server wouldn't be able to encrypt the data before sending the quote.

Therefore, the Server acts as the source of truth. It generates the Preimage, encrypts the data immediately, and then tells the Lightning Node: "I promise I know the key for this Hash. Collect money for me, and I'll reveal the key when you see the cash."

This is technically known as a HODL Invoice.

3. Step-by-Step Payment Flow
Generation: The Server generates a random 32-byte Preimage (R) and calculates its Hash (H).
Encryption: The Server encrypts the requested data using R.
Invoice Creation: The Server talks to the Lightning Node API: "Create an invoice for Hash H, but for 1000 sats." (The Node does not get R).
Quote: The Server sends the Invoice and Encrypted Data to the Client.
Payment: The Client broadcasts the payment for the Invoice to the Lightning Network.
Holding: The Lightning Node sees the incoming payment. It checks the Hash (H). It effectively says: "I see the money, but I can't finalize the transaction because I don't know the Key (R) yet." It enters a HODL state.
Notification: The Lightning Node notifies our Server: "Incoming payment for Hash H detected."
Settlement (The Atomic Swap): Our Server sees this notification. It sends the Preimage (R) to the Lightning Node to "settle" the invoice.
Reveal: The Lightning Node broadcasts R to the network to claim the funds.
Unlock: The Client’s wallet learns R as part of Lightning payment settlement. The Client now has the Key to decrypt the data.
4. Preserving the Invariant
Invariant: "The lightning payment preimage revealed upon successful settlement is identical to the symmetric key required to decrypt the ciphertext."

This flow preserves it perfectly:

The data is encrypted with R.
The payment cannot settle until R is revealed to the network.
Once R is revealed to settle, the Client possesses it.
5. New Assumptions
Server Availability: The Server must be online to "settle" the invoice (Step 8). If the Server goes offline after the Client pays but before settlement, the payment will eventually timeout and return to the Client (no funds lost), but the Client won't get the key.
Node Trust: We trust our own Lightning Node to correctly enforce HTLC settlement semantics once provided the preimage. This is equivalent to trusting the node to follow the Lightning protocol, not to act honestly on our behalf. (We do not need to trust the Client or the Buyer).