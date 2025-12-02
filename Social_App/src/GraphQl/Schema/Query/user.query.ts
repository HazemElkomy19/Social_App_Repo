
import { GraphQLInt, GraphQLList, GraphQLNonNull, GraphQLObjectType, GraphQLString } from "graphql";
import { sayHelloType } from "../../Types/user.types";
import { userArgs } from "../../Args/user.args";
import UserResolver  from "../../Resolvers/user.resolvers";
import { userType } from "../../Types/user.types";





class UserQuery {

private userResolver:UserResolver = new UserResolver();

  register (){
    return {
      sayHello: {
        type: sayHelloType,
        args:userArgs,
        resolve: this.userResolver.sayHello,

      },
      listUsers:{
        type: new GraphQLList(userType),
        resolve: this.userResolver.listUsers,
      }
    }
  }
    
}

export default new UserQuery();