import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { IStorageProvider, UploadResult, MulterFile } from './storage-provider.interface';

@Injectable()
export class LocalStorageProvider implements IStorageProvider {
  private readonly basePath: string;

  constructor(private config: ConfigService) {
    this.basePath = this.config.get<string>('storage.localPath') ?? 'storage';
    this.ensureDir(this.basePath);
  }

  private ensureDir(dir: string): void {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  async upload(file: MulterFile, relativePath: string): Promise<UploadResult> {
    const fullDir = path.join(this.basePath, path.dirname(relativePath));
    this.ensureDir(fullDir);
    const key = path.join(relativePath, file.originalname || `file-${Date.now()}`);
    const fullPath = path.join(this.basePath, key);
    fs.writeFileSync(fullPath, file.buffer);
    const url = `/storage/${key}`;
    return { key, url };
  }
}
