import { UserModel } from "../../DB/Models";
import { UserRepository } from "../../DB/Repositories";


class UserResolver {
  private userRepo:UserRepository = new UserRepository(UserModel);

  sayHello = (__:any,args: any,context: any) => {
         
          return { name: args.name, age: args.age }
   }
   listUsers = async (__:any,args: any,context: any) => {
    return await this.userRepo.findDocuments();
    
   }
    
}
export default  UserResolver;