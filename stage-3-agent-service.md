Stage 3: Paid Agent Service
This document describes a minimal Paid Agent Service built directly on top of our atomic payment protocol.

1. What is an "Agent Service"?
In this context, an Agent Service is an automated endpoint where one software agent (the Providing Agent) offers a specific resource to another software agent (the Requesting Agent) in exchange for a cryptographically verified payment.

Unlike human commerce, there is no negotiation, small talk, or ambiguity. The service is defined by strict inputs, outputs, and pricing.

2. Service Definition
We are building the "Hello World" of paid agent services: The Locked Paragraph.

The Resource: A fixed paragraph of text (e.g., a release code, a secret coordinate, or a stanza of poetry).
The Price: 100 Satoshis (fixed).
The Interface: HTTP GET request.
The Output: A cryptographic lockbox containing the resource, openable only by paying the price.
3. Step-by-Step Flow
This service uses the same atomic payment-for-delivery pattern defined in protocol.md.


Request: The Requesting Agent asks: "Give me the paragraph." GET /service/paragraph
Offer: The Providing Agent:
Generates a unique Key (Preimage R).
Encrypts the paragraph with R.
Creates an Invoice for 100 sats linked to H(R).
Returns the Invoice and the Encrypted Paragraph.
Consideration: The Requesting Agent checks the invoice amount (100 sats). If acceptable, it proceeds.
Payment: The Requesting Agent pays the Invoice on the Lightning Network.
Settlement: To claim the 100 sats, the Providing Agent (via the Lightning Node) reveals the Key (R) to the network.
Consumption: The Requesting Agent learns R as part of Lightning payment settlement and decrypts the paragraph.
4. Why Determinism and Fixed Pricing Matter
For autonomous agents to interact successfully, complexity must be minimized.

Fixed Pricing (100 sats): Allows the Requesting Agent to have a hard-coded budget or simple logic ("Check if price <= 100"). It removes the need for complex bidding or negotiation logic.
Determinism: The service always behaves the same way. It always returns encrypted text. It always uses the same protocol. This reliability allows developers to build complex chains of agent interactions (Service A buys from Service B to sell to Service C) without fear of unexpected behavior.
5. Real-World Generalizations
While "selling a paragraph" is simple, this exact pattern generalizes to valuable digital commodities:

API Keys: Instead of a paragraph, selling a bearer token that allows 1000 API calls.
Computation: Instead of text, selling the result of a complex calculation or AI inference.
Storage: Selling the decryption key for a file hosted on a decentralized server.
WiFi Access: Selling the password for a local hotspot.
In all cases, the "Atomic Swap" ensures that the Requesting Agent never pays without getting the digital good, and the Providing Agent never gives up the good without getting paid.