import { GraphQLInt, GraphQLNonNull, GraphQLString } from "graphql";


export const userArgs = {
            name:{type:GraphQLString , description:"Name of the person"},
            age:{type:new GraphQLNonNull(GraphQLInt) , description:"Age of the person"},
}