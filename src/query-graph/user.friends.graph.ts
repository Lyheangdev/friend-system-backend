import { getNeo4jSession } from "../drivers/neo4j";
import { getNeo4jPagination } from "../utils/common";
import { INeo4jPagination } from "./common.type";
import { EFriendStatus, EUserConnection } from "./user.friend.enum";
import {
  IFriendAccept,
  IFriendBlock,
  IFriendReject,
  IFriendRequest,
  IMutualFriend,
  IUnfriend,
  IUser,
} from "./user.friend.type";
import neo4j from "neo4j-driver";

/**
 * @returns
 * @description: Destroy all nodes and its associated relationships
 */
export const deleteAllNodes = async () => {
  const session = getNeo4jSession();
  try {
    const { summary, records } = await session.run(`MATCH (n) DETACH DELETE n`);
    return { summary: summary?.query, records, error: null, metadata: null };
  } catch (error) {
    console.error("Unexpected Error:", error);
    return { summary: null, records: null, error, metadata: null };
  } finally {
    await session.close();
  }
};

/**
 * @returns
 * @description: Update node constrain
 */
export const updateUserConstraint = async () => {
  const session = getNeo4jSession();
  try {
    const { summary, records } = await session.run(
      `
      CREATE CONSTRAINT usr_name IF NOT EXISTS FOR (usr:User) REQUIRE usr.name IS UNIQUE`,
    );
    return { summary: summary?.query, records, error: null, metadata: null };
  } catch (error) {
    console.error("Unexpected Error:", error);
    return { summary: null, records: null, error, metadata: null };
  } finally {
    await session.close();
  }
};

/**
 * @param user
 * @returns
 * @description: Create user information
 */
export const createUser = async (user: IUser) => {
  const session = getNeo4jSession();
  try {
    const { summary, records } = await session.run(
      `CREATE (:User {id:$id, name:$name, nickName:$nickName, gender:$gender, username:$username, profileCover:$profileCover, profilePicture:$profilePicture, contact:$contact, gmail:$gmail, isVerified:$isVerified})`,
      {
        id: user.id,
        name: user.name,
        nickName: user.nickName,
        gender: user.gender,
        username: user.username,
        profileCover: user.profileCover,
        profilePicture: user.profilePicture,
        contact: user.contact,
        gmail: user.gmail,
        isVerified: user.isVerified,
      },
    );
    return { summary: summary?.query, records, error: null, metadata: null };
  } catch (error) {
    // console.error("Unexpected Error:", error);
    return { summary: null, records: null, error, metadata: null };
  } finally {
    await session.close();
  }
};

/**
 * @param metadata
 * @returns
 * @description: Get all general users
 */
export const getAllUsers = async (metadata: INeo4jPagination) => {
  const { page, pageSize } = metadata;
  const { skip, limit } = getNeo4jPagination(page, pageSize);

  const session = getNeo4jSession();
  try {
    const counterResult = await session.run(
      `MATCH (users:User) RETURN count(users) as total`,
    );

    const { summary, records } = await session.run(
      `MATCH (users:User) RETURN users SKIP $skip LIMIT $limit`,
      { skip: neo4j.int(skip), limit: neo4j.int(limit) },
    );

    const total = counterResult.records[0].get("total").toNumber();
    const totalPage = Math.ceil(total / pageSize);

    return {
      summary: summary?.query,
      records: records?.map((d) => d["_fields"][0]["properties"]),
      error: null,
      metadata: { page, pageSize, total, totalPage },
    };
  } catch (error) {
    console.error("Unexpected Error:", error);
    return { summary: null, records: null, error, metadata: null };
  } finally {
    await session.close();
  }
};

/**
 * @param args
 * @returns
 * @description: Request a friend to someone else
 */
export const requestFriend = async (args: IFriendRequest) => {
  const { userSendRequestId, userReceiveRequestId } = args;
  const session = getNeo4jSession();
  try {
    const { summary, records } = await session.run(
      `
      MATCH (userSendRequestTo:User {id:$userSendRequestId})
      MATCH (userReceiveRequestFrom:User {id:$userReceiveRequestId})
      MERGE (userSendRequestTo)-[:${EUserConnection.ADD_FRIEND_TO}]->(userReceiveRequestFrom)
      RETURN userReceiveRequestFrom.id as id, userReceiveRequestFrom.name as name, ${EFriendStatus.NOT_FRIEND} as status
    `,
      {
        userSendRequestId,
        userReceiveRequestId,
      },
    );
    return {
      summary: summary?.query,
      records: records.map((record) => ({
        id: record.has("id") ? record.get("id") : null,
        name: record.has("name") ? record.get("name") : null,
        status: record.has("status") ? record.get("status") : null,
      })),
      error: null,
      metadata: null,
    };
  } catch (error) {
    console.error("Unexpected Error:", error);
    return { summary: null, records: null, error, metadata: null };
  } finally {
    await session.close();
  }
};

/**
 * @param userReceiveRequestId
 * @returns
 * @description: Get all requests that people send you friend request
 */
export const getAllMyPendingAcceptFriendRequest = async (
  userReceiveRequestId: string,
  metadata: INeo4jPagination,
) => {
  const { page, pageSize } = metadata;
  const { skip, limit } = getNeo4jPagination(page, pageSize);

  const session = getNeo4jSession();
  try {
    const counterResult = await session.run(
      `MATCH (sendFriendRequestUsers:User)-[:${EUserConnection.HAS_FRIEND_WITH}]->(me:User {id:$userReceiveRequestId}) RETURN count(sendFriendRequestUsers) as total`,
      { userReceiveRequestId },
    );

    const { summary, records } = await session.run(
      `MATCH (sendFriendRequestUsers:User)-[:${EUserConnection.ADD_FRIEND_TO}]->(me:User {id:$userReceiveRequestId})
       RETURN sendFriendRequestUsers SKIP $skip LIMIT $limit`,
      {
        skip: neo4j.int(skip),
        limit: neo4j.int(limit),
        userReceiveRequestId,
      },
    );

    const total = counterResult.records[0].get("total").toNumber();
    const totalPage = Math.ceil(total / pageSize);

    return {
      summary: summary?.query,
      records: records?.map((d) => d["_fields"][0]["properties"]),
      error: null,
      metadata: { page, total, pageSize, totalPage },
    };
  } catch (error) {
    console.error("Unexpected Error:", error);
    return { summary: null, records: null, error, metadata: null };
  } finally {
    await session.close();
  }
};

/**
 * @param args
 * @returns
 * @description: Accept a friend request that someone sent to you
 */
export const acceptFriendRequest = async (args: IFriendAccept) => {
  const { userAcceptRequestId, userSendRequestId } = args;
  const session = getNeo4jSession();
  const transaction = await session.beginTransaction();
  try {
    const { summary, records } = await transaction.run(
      `
      MATCH (userAcceptRequest:User {id:$userAcceptRequestId})
      MATCH (userSendRequest:User {id:$userSendRequestId})
      MERGE (userSendRequest)-[:${EUserConnection.HAS_FRIEND_WITH} {isBlocked: false}]->(userAcceptRequest)
      MERGE (userAcceptRequest)-[:${EUserConnection.HAS_FRIEND_WITH} {isBlocked: false}]->(userSendRequest)
      RETURN userSendRequest.id as id, userSendRequest.name as name, ${EFriendStatus.ACCEPT_FRIEND} as status
      `,
      {
        userAcceptRequestId,
        userSendRequestId,
      },
    );

    await transaction.run(
      `
      MATCH (:User {id:$userSendRequestId})-[addFriendRelation:${EUserConnection.ADD_FRIEND_TO}]-(:User {id:$userAcceptRequestId})
      DELETE addFriendRelation
      `,
      { userAcceptRequestId, userSendRequestId },
    );

    await transaction.commit();
    return {
      summary: summary?.query,
      records: records?.map((record) => ({
        id: record.has("id") ? record.get("id") : null,
        name: record.has("name") ? record.get("name") : null,
        status: record.has("status") ? record.get("status") : null,
      })),
      error: null,
      metadata: null,
    };
  } catch (error) {
    console.error("Unexpected Error:", error);
    await transaction.rollback();
    return { summary: null, records: null, error, metadata: null };
  } finally {
    await transaction.close();
    await session.close();
  }
};

/**
 * @param userSendRequestId
 * @param pagination
 * @returns
 * @description: Get all friends that you have sent request to
 */
export const getAllMyPendingFriendSentRequest = async (
  userSendRequestId: string,
  metadata: INeo4jPagination,
) => {
  const { page, pageSize } = metadata;
  const { skip, limit } = getNeo4jPagination(page, pageSize);

  const session = getNeo4jSession();
  try {
    const counterResult = await session.run(
      `MATCH (:User {id:$userSendRequestId})-[:${EUserConnection.ADD_FRIEND_TO}]->(myFutureFriends:User) RETURN count(myFutureFriends) as total`,
      {
        userSendRequestId,
      },
    );

    const { summary, records } = await session.run(
      `
      MATCH (:User {id:$userSendRequestId})-[:${EUserConnection.ADD_FRIEND_TO}]->(myFutureFriends:User)
      RETURN myFutureFriends SKIP $skip LIMIT $limit
    `,
      {
        userSendRequestId,
        skip: neo4j.int(skip),
        limit: neo4j.int(limit),
      },
    );

    const total = counterResult.records[0].get("total").toNumber();
    const totalPage = Math.ceil(total / pageSize);

    return {
      summary: summary?.query,
      records: records?.map((d) => d["_fields"][0]["properties"]),
      error: null,
      metadata: { page, pageSize, total, totalPage },
    };
  } catch (error) {
    console.error("Unexpected Error:", error);
    return { summary: null, records: null, error, metadata: null };
  } finally {
    await session.close();
  }
};

/**
 * @param userId
 * @param pagination
 * @returns
 * @description: Get all your friends
 */
export const getAllMyfriends = async (
  userId: string,
  metadata: INeo4jPagination,
  blocked = false,
) => {
  const { page, pageSize } = metadata;
  const { skip, limit } = getNeo4jPagination(page, pageSize);

  const session = getNeo4jSession();
  try {
    const counterResult = await session.run(
      `MATCH (:User {id:$userId})-[:${EUserConnection.HAS_FRIEND_WITH} {isBlocked: $blocked}]->(allFriends:User) RETURN count(allFriends) as total`,
      { userId, blocked },
    );

    const { summary, records } = await session.run(
      `MATCH (:User {id:$userId})-[r:${EUserConnection.HAS_FRIEND_WITH} {isBlocked: $blocked}]->(allFriends:User) 
       RETURN allFriends as friend,r.isBlocked as blocked SKIP $skip LIMIT $limit
      `,
      {
        userId,
        blocked,
        skip: neo4j.int(skip),
        limit: neo4j.int(limit),
      },
    );

    console.log(JSON.stringify(records, null, 2));

    const total = counterResult.records[0].get("total").toNumber();
    const totalPage = Math.ceil(total / pageSize);

    return {
      summary: summary?.query,
      records: records.map((record) => ({
        ...(record.get("friend")?.["properties"] || {}),
        blocked: record.get("blocked"),
      })),
      error: null,
      metadata: { page, pageSize, total, totalPage },
    };
  } catch (error) {
    console.error("Unexpected Error:", error);
    return { summary: null, records: null, error, metadata: null };
  } finally {
    await session.close();
  }
};

/**
 * @param args
 * @param pagination
 * @returns
 * @description: Get mutual friends
 */
export const getMutualFriends = async (
  args: IMutualFriend,
  metadata: INeo4jPagination,
) => {
  const { myId, myFriendId } = args;
  const { page, pageSize } = metadata;
  const { skip, limit } = getNeo4jPagination(page, pageSize);

  const session = getNeo4jSession();
  try {
    const counterResult = await session.run(
      `MATCH (me:User {id:$myId})-[:${EUserConnection.HAS_FRIEND_WITH}]->(mutualFriends:User)-[:${EUserConnection.HAS_FRIEND_WITH}]->(myAnotherFriend:User {id:$myFriendId}) RETURN count(mutualFriends) as total`,
      {
        myId,
        myFriendId,
      },
    );

    const { summary, records } = await session.run(
      `MATCH (me:User {id:$myId})-[:${EUserConnection.HAS_FRIEND_WITH}]->(mutualFriends:User)-[:${EUserConnection.HAS_FRIEND_WITH}]->(myAnotherFriend:User {id:$myFriendId}) RETURN mutualFriends SKIP $skip LIMIT $limit`,
      {
        myId,
        myFriendId,
        skip: neo4j.int(skip),
        limit: neo4j.int(limit),
      },
    );

    const total = counterResult.records[0].get("total").toNumber();
    const totalPage = Math.ceil(total / pageSize);

    return {
      summary: summary?.query,
      records: records?.map((d) => d["_fields"][0]["properties"]),
      error: null,
      metadata: { page, pageSize, total, totalPage },
    };
  } catch (error) {
    console.error("Unexpected Error:", error);
    return { summary: null, records: null, error, metadata: null };
  } finally {
    await session.close();
  }
};

export const blockFriend = async (arg: IFriendBlock) => {
  const session = getNeo4jSession();
  try {
    const { summary, records } = await session.run(
      `
    MATCH (requestBlockUser:User {id:$requestBlockUserId})-[r:${EUserConnection.HAS_FRIEND_WITH}]->(blockedUser:User {id:$blockedUserId}) 
    SET r.isBlocked = true
    RETURN blockedUser.id as id, blockedUser.name as name, ${EFriendStatus.BLOCKED} as status
    `,
      {
        requestBlockUserId: arg.userRequestBlockId,
        blockedUserId: arg.useGetBlockedId,
      },
    );
    return {
      summary: summary?.query,
      records: records?.map((record) => ({
        id: record.has("id") ? record.get("id") : null,
        name: record.has("name") ? record.get("name") : null,
        status: record.has("status") ? record.get("status") : null,
      })),
      error: null,
      metadata: null,
    };
  } catch (error) {
    console.error("Unexpected Error:", error);
    return { summary: null, records: null, error, metadata: null };
  } finally {
    await session.close();
  }
};

export const unFriend = async (arg: IUnfriend) => {
  const session = getNeo4jSession();
  try {
    const { summary, records } = await session.run(
      `
      MATCH (:User {id:$myId})-[r1:${EUserConnection.HAS_FRIEND_WITH}]->(friend:User {id:$myFriendId})
      MATCH (:User {id:$myFriendId})-[r2:${EUserConnection.HAS_FRIEND_WITH}]->(:User {id:$myId})
      DELETE r1,r2
      RETURN friend.id as id, friend.name as name, ${EFriendStatus.UNFRIEND} as status
    `,
      {
        myId: arg.myId,
        myFriendId: arg.myFriendId,
      },
    );
    return {
      summary: summary?.query,
      records: records?.map((record) => ({
        id: record.has("id") ? record.get("id") : null,
        name: record.has("name") ? record.get("name") : null,
        status: record.has("status") ? record.get("status") : null,
      })),
      error: null,
      metadata: null,
    };
  } catch (error) {
    console.error("Unexpected Error:", error);
    return { summary: null, records: null, error, metadata: null };
  } finally {
    await session.close();
  }
};

export const rejectFriend = async (arg: IFriendReject) => {
  const session = getNeo4jSession();
  try {
    const { summary, records } = await session.run(
      `
     MATCH (requestUser:User {id:$userRequestId})-[r:${EUserConnection.ADD_FRIEND_TO}]->(receiveUser:User {id:$receiveRequestId})
     DELETE r
     RETURN requestUser.id as id, requestUser.name as name, ${EFriendStatus.REJECT_FRIEND} as status
    `,
      {
        userRequestId: arg.userRequestId,
        receiveRequestId: arg.userRejectId,
      },
    );
    return {
      summary: summary?.query,
      records: records?.map((record) => ({
        id: record.has("id") ? record.get("id") : null,
        name: record.has("name") ? record.get("name") : null,
        status: record.has("status") ? record.get("status") : null,
      })),
      error: null,
      metadata: null,
    };
  } catch (error) {
    console.error("Unexpected Error:", error);
    return { summary: null, records: null, error, metadata: null };
  } finally {
    await session.close();
  }
};
