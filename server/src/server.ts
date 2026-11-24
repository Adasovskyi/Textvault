import { env } from './shared/config/env';
import app from './app';
import { checkDatabaseConnection } from './shared/database/db';
import { startStorageCleanupCron } from './modules/storage/storage.cron';

async function bootstrap() {
    try {
        await checkDatabaseConnection();
        startStorageCleanupCron();

        app.listen(env.PORT, () => {
            console.log(`The TextVault has been launched on://localhost:${env.PORT}`);
        });
    } catch (error) {
        console.error('Server initialization error:', error);
        process.exit(1);
    }
}

bootstrap();