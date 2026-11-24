import { Request, Response, NextFunction } from 'express';
import { storageService } from './storage.service';
import { SavePackageDto, SharePackageDto } from './storage.types';

export class StorageController {
    public async savePackage(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const dto = req.body as SavePackageDto;
            const saved = await storageService.savePackage(req.user!.id, dto);
            res.status(201).json({ package: saved });
        } catch (error) {
            next(error);
        }
    }

    public async listPackages(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const data = await storageService.listUserPackages(req.user!.id);
            res.status(200).json(data);
        } catch (error) {
            next(error);
        }
    }

    public async deletePackage(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const packageId = String(req.params.id);
            await storageService.deletePackage(req.user!.id, packageId);
            res.status(200).json({ message: 'Package successfully deleted' });
        } catch (error) {
            next(error);
        }
    }

    public async sharePackage(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const packageId = String(req.params.id);
            const dto = req.body as SharePackageDto;
            const updated = await storageService.generateShareLink(req.user!.id, packageId, dto);
            res.status(200).json({ package: updated });
        } catch (error) {
            next(error);
        }
    }

    public async getSharedPackage(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const token = String(req.params.token);
            const result = await storageService.getSharedPackageByToken(token);
            res.status(200).json(result);
        } catch (error) {
            next(error);
        }
    }
}

export const storageController = new StorageController();