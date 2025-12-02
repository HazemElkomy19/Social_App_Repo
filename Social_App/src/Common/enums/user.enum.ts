enum UserRoles {
    ADMIN = "admin",
    USER = "user"
}
enum UserGender {
    MALE = "male",
    FEMALE = "female",
    OTHER = "other"
}
enum UserProvider {
    LOCAL = "local",
    GOOGLE = "google"
}
enum OTPType {
    CONFIRMATION = "confirmation",
    RESET_PASSWORD = "reset_password",
    TWO_FACTOR_AUTH = "two_factor_auth",
    EMAIL_UPDATE = "email_update"
}
enum FriendshipStatus {
    PENDING = "pending",
    ACCEPTED = "accepted",
    REJECTED = "rejected"
}


export {UserRoles,UserGender,UserProvider,OTPType,FriendshipStatus};