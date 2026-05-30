type IUserGender = "male" | "female";

export interface IUser {
  id: string;
  name: string;
  nickName?: string | null;
  gender: IUserGender;
  username?: string | null;
  profileCover?: string | null;
  profilePicture?: string | null;
  contact?: string | null;
  gmail?: string | null;
  isVerified?: boolean;
}

export interface IFriendRequest {
  userSendRequestId: string;
  userReceiveRequestId: string;
}

export interface IFriendAccept {
  userAcceptRequestId: string;
  userSendRequestId: string;
}

export interface IFriendBlock {
  userRequestBlockId: string;
  useGetBlockedId: string;
}

export interface IMutualFriend {
  myId: string;
  myFriendId: string;
}

export type IUnfriend = IMutualFriend;

export interface IFriendReject {
  userRejectId: string;
  userRequestId: string;
}
