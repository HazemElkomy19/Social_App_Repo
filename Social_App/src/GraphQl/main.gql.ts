import { GraphQLSchema, GraphQLString, GraphQLInt, GraphQLNonNull } from "graphql";
import { GraphQLObjectType } from "graphql";
import userQuery from "./Schema/Query/user.query";

export const mainSchema = new GraphQLSchema({
  query: new GraphQLObjectType( {
    name:"QueryMainSchema",
    description:"This is the query main schema",
    fields:{
      ...userQuery.register()
    }
  }),
  mutation: new GraphQLObjectType({
    name:"MutationMainSchema",
    description:"This is the mutation main schema",
    fields:{
      mutationHello: {
        type: GraphQLInt,
        resolve: () => 123332,
      }
    }
  }),
})