export interface MulterFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface UploadResult {
  key: string;
  url: string;
}

export interface IStorageProvider {
  upload(file: MulterFile, path: string): Promise<UploadResult>;
  getSignedUrl?(key: string): Promise<string>;
}
