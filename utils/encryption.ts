// PERSONAL: Client-side document encryption utilities
// PURPOSE: Provide end-to-end encryption for sensitive rental application documents
// DATE: February 6, 2026
// 
// AI SOURCE: ChatGPT helped me understand Web Crypto API and AES-GCM implementation
// EXTERNAL: Web Crypto API documentation - https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API
// 
// SECURITY FEATURES I IMPLEMENTED:
// - AES-GCM 256-bit encryption (industry standard)
// - Random IV generation for each file
// - Optional password-based key derivation (PBKDF2)
// - Key export for secure storage
// 
// USAGE:
// - Encrypt files before uploading to Supabase Storage
// - Decrypt files after downloading for user viewing
// - Store encryption keys in filename metadata (not in database)
//
// PERSONAL NOTES:
// - I chose AES-GCM over AES-CBC for authenticated encryption
// - I use 12-byte IV (recommended for AES-GCM)
// - I use 100,000 iterations for PBKDF2 (balance of security and performance)

export class DocumentEncryption {
    // PERSONAL: Generate random AES-GCM key
    // AI SOURCE: ChatGPT helped me understand crypto.subtle.generateKey
    private static async generateKey(): Promise<CryptoKey> {
        return await crypto.subtle.generateKey(
            {
                name: 'AES-GCM',
                length: 256, // PERSONAL: I chose 256-bit for maximum security
            },
            true,
            ['encrypt', 'decrypt']
        )
    }

    // PERSONAL: Derive encryption key from user password
    // PURPOSE: Allow password-based encryption as alternative to random keys
    // EXTERNAL: PBKDF2 algorithm from Web Crypto API
    private static async deriveKeyFromPassword(password: string, salt: Uint8Array): Promise<CryptoKey> {
        const encoder = new TextEncoder()
        const keyMaterial = await crypto.subtle.importKey(
            'raw',
            encoder.encode(password),
            'PBKDF2',
            false,
            ['deriveBits', 'deriveKey']
        )

        return await crypto.subtle.deriveKey(
            {
                name: 'PBKDF2',
                salt: salt,
                iterations: 100000, // PERSONAL: I chose 100k iterations for security
                hash: 'SHA-256',
            },
            keyMaterial,
            { name: 'AES-GCM', length: 256 },
            true,
            ['encrypt', 'decrypt']
        )
    }

    // PERSONAL: Encrypt file with AES-GCM
    // PURPOSE: Encrypt document before uploading to Supabase
    // RETURNS: Encrypted data, key string, IV, and optional salt
    // AI SOURCE: ChatGPT helped me structure this function
    static async encryptFile(file: File, userPassword?: string): Promise<{
        encryptedData: ArrayBuffer
        key: string
        iv: Uint8Array
        salt?: Uint8Array
    }> {
        const fileBuffer = await file.arrayBuffer()
        const iv = crypto.getRandomValues(new Uint8Array(12)) // PERSONAL: 12-byte IV for AES-GCM

        let key: CryptoKey
        let salt: Uint8Array | undefined

        if (userPassword) {
            // PERSONAL: Use password-based encryption if password provided
            salt = crypto.getRandomValues(new Uint8Array(16))
            key = await this.deriveKeyFromPassword(userPassword, salt)
        } else {
            // PERSONAL: Use random key (my default approach)
            key = await this.generateKey()
        }

        // PERSONAL: Perform AES-GCM encryption
        const encryptedData = await crypto.subtle.encrypt(
            {
                name: 'AES-GCM',
                iv: iv,
            },
            key,
            fileBuffer
        )

        // PERSONAL: Export key as hex string for storage in filename
        // NOTE: I store this in filename metadata, not in database
        const exportedKey = await crypto.subtle.exportKey('raw', key)
        const keyString = Array.from(new Uint8Array(exportedKey))
            .map(b => b.toString(16).padStart(2, '0'))
            .join('')

        return {
            encryptedData,
            key: keyString,
            iv,
            salt
        }
    }

    // PERSONAL: Decrypt file with AES-GCM
    // PURPOSE: Decrypt document after downloading from Supabase
    // RETURNS: Decrypted file data as ArrayBuffer
    // AI SOURCE: ChatGPT helped me understand the decryption flow
    static async decryptFile(
        encryptedData: ArrayBuffer,
        keyString: string,
        iv: Uint8Array,
        userPassword?: string,
        salt?: Uint8Array
    ): Promise<ArrayBuffer> {
        let key: CryptoKey

        if (userPassword && salt) {
            // PERSONAL: Derive key from password if provided
            key = await this.deriveKeyFromPassword(userPassword, salt)
        } else {
            // PERSONAL: Import key from hex string (my default approach)
            const keyBytes = new Uint8Array(
                keyString.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16))
            )
            key = await crypto.subtle.importKey(
                'raw',
                keyBytes,
                'AES-GCM',
                false,
                ['decrypt']
            )
        }

        // PERSONAL: Perform AES-GCM decryption
        return await crypto.subtle.decrypt(
            {
                name: 'AES-GCM',
                iv: iv,
            },
            key,
            encryptedData
        )
    }
}

// PERSONAL: Example usage in my DocumentUpload component
/*
// Before upload:
const { encryptedData, key, iv } = await DocumentEncryption.encryptFile(file)
// I store the encrypted data in Supabase, save key/iv in filename metadata

// For download:
const decryptedData = await DocumentEncryption.decryptFile(encryptedData, key, iv)
const decryptedFile = new Blob([decryptedData], { type: originalMimeType })
*/