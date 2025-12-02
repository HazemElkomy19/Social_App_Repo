// src/utils/Services/s3-client.utils.ts
import { S3Client, PutObjectCommandInput, PutObjectCommand ,GetObjectCommand,DeleteObjectCommand,DeleteObjectsCommand} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import fs, { ReadStream } from "fs";
import { Upload } from "@aws-sdk/lib-storage";

interface IPutObjectCommandInput extends PutObjectCommandInput {
    Body: string | Buffer | ReadStream;
}

export class s3ClientService {
    private s3Client = new S3Client({
        region: process.env.AWS_REGION as string,
        credentials: {
            accessKeyId: process.env.AWS_ACCESS_KEY_ID as string,
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY as string,
        },
    });
    private key_folder = process.env.AWS_KEY_FOLDER as string;

    async getfileWithSignedUrl(key:string , expiresIn=60){
        const getCommand = new GetObjectCommand({
            Bucket: process.env.AWS_BUCKET_NAME as string,
            Key: key,
            
        });
        return await getSignedUrl(this.s3Client,getCommand,{expiresIn});
    }

    async uploadfileOnS3(file: Express.Multer.File, key: string) {
        const keyName = `${this.key_folder}/${key}/${Date.now()}-${file.originalname}`;

        const params: IPutObjectCommandInput = {
            Bucket: process.env.AWS_BUCKET_NAME as string,
            Key: keyName,
            Body: fs.createReadStream(file.path), // file.path will now be valid
            ContentType: file.mimetype,
        };

        const putObjectCommand = new PutObjectCommand(params);
        
      
        await this.s3Client.send(putObjectCommand);
        const signedUrl = await this.getfileWithSignedUrl(keyName);
        return {
            key:keyName,
            url:signedUrl
        };
            
           
    }
    async deleteFileFromS3(key:string){
        const deleteCommand = new DeleteObjectCommand({
            Bucket: process.env.AWS_BUCKET_NAME as string,
            Key: key,
        });
       return await this.s3Client.send(deleteCommand);
    }
    async DeleteBulkFilesFromS3(keys:string[]){
        const deleteCommand = new DeleteObjectsCommand({
            Bucket: process.env.AWS_BUCKET_NAME as string,
            Delete:{Objects:keys.map(key=>({Key:key}))},
        });
       return await this.s3Client.send(deleteCommand);
    }

    async uploadFilesOnS3(files: Express.Multer.File[], key: string) {
        const uploadedData = await Promise.all(files.map(file => this.uploadfileOnS3(file, key)));
        return uploadedData;
    }

    

 async uploadLargeFile(file:Express.Multer.File , key:string) {
    const keyName = `${this.key_folder}/${key}/${Date.now()}-${file.originalname}`;

    const params: IPutObjectCommandInput = {
        Bucket: process.env.AWS_BUCKET_NAME as string,
        Key: keyName,
        Body: fs.createReadStream(file.path), // file.path will now be valid
        ContentType: file.mimetype,
    };

  const upload = new Upload({
    client: this.s3Client,
    params,
    queueSize: 4,       // how many parts to upload in parallel
    partSize: 5 * 1024 * 1024, // each part = 5 MB
    leavePartsOnError: false, // auto-cleanup failed parts
  });

  upload.on("httpUploadProgress", (progress) => {
    console.log(`Uploaded ${progress.loaded} bytes of ${progress.total}`);
  });

  await upload.done();
}
}