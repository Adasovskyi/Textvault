/**
 * Пакет публічного ключа
 */
export interface PublicKeyPacket {
    version: '1.0';
    algorithm: 'ECC-P256';         // Ідентифікатор асиметричного алгоритму
    publicKey: string;             // Публічний ключ
    fingerprint: string;           // SHA-256 цифровий відбиток ключа
    createdAt: string;             // Час створення ключа
}

/**
 * Пакет приватного ключа
 */
export interface PrivateKeyPacket {
    version: '1.0';
    algorithm: 'ECC-P256';
    encryptionAlgorithm: 'AES-GCM-256';
    kdf: 'PBKDF2-SHA256';
    iterations: number;            // Кількість ітерацій PBKDF2
    salt: string;                  // Випадкова сіль для виведення ключа з пароля
    iv: string;                    // Вектор ініціалізації AES-GCM
    encryptedPrivateKey: string;   // Зашифрований приватний ключ
    createdAt: string;
}

/**
 * Зашифрований пакет даних
 */
export interface EncryptedDataPacket {
    version: '1.0';
    algorithm: 'HYBRID-ECC-P256-AES-GCM-256';
    ephemeralPublicKey: string;    // Одноразовий публічний ключ відправника для ECDH
    encryptedSessionKey: string;   // Сеансовий ключ AES-GCM, зашифрований через публічний ключ одержувача
    iv: string;                    // Вектор ініціалізації для основного шифротексту
    ciphertext: string;            // Зашифрований текст повідомлення
    createdAt: string;
}

/**
 * Результат дешифрування
 */
export interface DecryptedResultPacket {
    plaintext: string;             // Відновлений відкритий текст
    decryptedAt: string;           // Позначка часу операції
    status: 'SUCCESS';             // Статус завершення процедури
    mode: 'ZERO_KNOWLEDGE_CLIENT' | 'DELEGATED_SERVER_API';
}