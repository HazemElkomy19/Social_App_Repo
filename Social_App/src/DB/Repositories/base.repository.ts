import mongoose, { FilterQuery, Model,ProjectionType,QueryOptions,UpdateQuery } from "mongoose";

export abstract class BaseRepository <T> {
    constructor(private model:Model<T>){
        
    }
  async createNewDocument(document:Partial<T>):Promise<T>{
    return await this.model.create(document);
 }
 
 async updateOneDocument(filters:FilterQuery<T>,updateObject:UpdateQuery<T>,options?:QueryOptions<T>):Promise<T | null>{
    return await this.model.findOneAndUpdate(filters,updateObject,options);
 }
 
 
 async deleteOneDocument(filters:FilterQuery<T>):Promise<T | null>{
    return await this.model.findOneAndDelete(filters);
 }
async deleteByIdDocument(id: mongoose.Types.ObjectId | mongoose.Schema.Types.ObjectId) {
    return await this.model.findByIdAndDelete(id as any);
}
 
 updateMultipleDocuments(){}
 
 deleteMultipleDocuments(){}
 
 async countDocuments(filters:FilterQuery<T> = {}):Promise<number>{
    return await this.model.countDocuments(filters);
 }
 
 async findOneDocument(filters:FilterQuery<T> , projection?:ProjectionType<T>,options?:QueryOptions<T>):Promise<T | null>{
    return await this.model.findOne(filters,projection,options);
 }

 async findDocumentById(id:mongoose.Types.ObjectId,projection?:ProjectionType<T>,options?:QueryOptions<T>):Promise<T | null>{
    return await this.model.findById(id,projection,options);
}

 async findDocuments(filters:FilterQuery<T> = {},projection?:ProjectionType<T>,options?:QueryOptions<T>):Promise<T[] | []>{
    return await this.model.find(filters,projection,options);
}

 findAndDeleteDocuments(){}
 
 findAndUpdateDocuments(){}
 

 

}