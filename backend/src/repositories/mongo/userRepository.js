import { User } from "./models.js";
import { mapDuplicate, toPlain, validId } from "./helpers.js";

export class MongoUserRepository {
  create(fields) {
    return mapDuplicate(async () => toPlain((await User.create(fields)).toObject()));
  }
  async findById(id) {
    return validId(id) ? toPlain(await User.findById(id).lean()) : null;
  }
  async findByEmail(email) {
    return toPlain(await User.findOne({ email }).lean());
  }
}
