import { storageRepository } from './storage.repository';

export const startStorageCleanupCron = (): void => {
    const INTERVAL_MS = 10 * 60 * 1000; // Перевірка кожні 10 хвилин
    setInterval(async () => {
        try {
            const deletedCount = await storageRepository.deleteExpiredPackages();
            if (deletedCount > 0) {
                console.log(`Expired TTL packets were automatically deleted: ${deletedCount}`);
            }
        } catch (error) {
            console.error('Error clearing expired packets', error);
        }
    }, INTERVAL_MS);
};