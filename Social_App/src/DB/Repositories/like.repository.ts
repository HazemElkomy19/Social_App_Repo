import { BaseRepository } from "./base.repository";
import { ILike } from "../../Common";
import { LikeModel } from "../Models";

export class LikeRepository extends BaseRepository<ILike> {
    constructor() {
        super(LikeModel);
    }
}
