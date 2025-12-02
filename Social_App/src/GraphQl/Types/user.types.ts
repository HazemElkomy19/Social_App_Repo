import { GraphQLInt, GraphQLNonNull, GraphQLObjectType, GraphQLString } from "graphql";

export const sayHelloType = new GraphQLObjectType({
          name:"SayHello",
          description:"This is the say hello type",
          fields:{
            name:{type:GraphQLString , description:"Name of the person"},
            age:{type:new GraphQLNonNull(GraphQLInt) , description:"Age of the person"},
          }
        })

export const userType = new GraphQLObjectType({
          name:"User",
          description:"This is the user type",
          fields:{
            firstName:{type:GraphQLString , description:"Name of the person"},
            lastName:{type:GraphQLString , description:"Name of the person"},
            email:{type:GraphQLString , description:"Name of the person"},
          }
        })     