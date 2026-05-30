import express from "express";
import type { Application, Request, Response } from "express";
import { initNeo4JDriver } from "./drivers/neo4j";
import {
  acceptFriendRequest,
  getMutualFriends,
  requestFriend,
  updateUserConstraint,
  createUser,
  deleteAllNodes,
  getAllUsers,
  getAllMyPendingAcceptFriendRequest,
  getAllMyPendingFriendSentRequest,
  getAllMyfriends,
  blockFriend,
  unFriend,
  rejectFriend,
} from "./query-graph/user.friends.graph";
import { generateUUID, getQueryPagination } from "./utils/common";

const app: Application = express();
const port = 3000;

// Enable URL-encoded form data parsing
app.use(express.urlencoded({ extended: true }));

// Middleware to parse JSON bodies
app.use(express.json());
initNeo4JDriver();

// Basic route
app.get("/", async (_: Request, res: Response) => {
  return res.send("Server worksƒ ok");
});

app.get("/social/update-constraint", async (_: Request, res: Response) => {
  const response = await updateUserConstraint();
  if (response?.error) {
    return res.status(500).json({
      code: 500,
      message: "Error",
      error: {
        code: (response?.error as any)?.["gqlStatus"],
        description: (response?.error as any)?.["gqlStatusDescription"],
      },
      data: null,
      query: null,
      metadata: null,
    });
  }
  return res.status(200).json({
    code: 200,
    message: "Success",
    query: response?.summary,
    error: null,
    data: response,
    metadata: null,
  });
});

app.get("/social/node/delete-all", async (__: Request, res: Response) => {
  const response = await deleteAllNodes();
  if (response?.error) {
    return res.status(500).json({
      code: 500,
      message: "Error",
      error: {
        code: (response?.error as any)?.["gqlStatus"],
        description: (response?.error as any)?.["gqlStatusDescription"],
      },
      data: null,
      query: null,
      metadata: null,
    });
  }
  return res.status(200).json({
    code: 200,
    message: "Success",
    data: response,
    error: null,
    query: response?.summary,
    metadata: null,
  });
});

app.post("/social/user/create", async (req: Request, res: Response) => {
  const userInfo = req.body;
  if (!userInfo) return res.send("Missing User Info.");
  const response = await createUser({
    id: generateUUID(),
    name: userInfo?.name || "",
    username: userInfo?.username || "",
    gender: userInfo?.gender || "male",
    contact: userInfo?.contact || null,
    gmail: userInfo?.gmail || null,
    nickName: userInfo?.nickName || null,
    profileCover: userInfo?.profileCover || null,
    profilePicture: userInfo?.profilePicture || null,
    isVerified: userInfo?.isVerified || false,
  });
  if (response?.error) {
    return res.status(500).json({
      code: 500,
      message: "Error",
      error: {
        code: (response?.error as any)?.["gqlStatus"],
        description: (response?.error as any)?.["gqlStatusDescription"],
      },
      data: null,
      query: null,
      metadata: null,
    });
  }
  return res.status(200).json({
    code: 200,
    message: "Success",
    error: null,
    query: response?.summary,
    data: response,
    metadata: null,
  });
});

app.get("/social/users", async (req: Request, res: Response) => {
  const { page, pageSize } = getQueryPagination(req);

  const responses = await getAllUsers({ page, pageSize });
  if (responses?.error) {
    return res.status(500).json({
      code: 500,
      message: "Error",
      error: {
        code: (responses?.error as any)?.["gqlStatus"],
        description: (responses?.error as any)?.["gqlStatusDescription"],
      },
      data: null,
      query: null,
      metadata: null,
    });
  }
  return res.status(200).json({
    status: 200,
    message: "Success",
    error: null,
    data: responses?.records,
    query: responses?.summary,
    metadata: responses?.metadata,
  });
});

app.post(
  "/social/friend/waiting-accept",
  async (req: Request, res: Response) => {
    const { userReceiveRequestId = "" } = req.body || {};
    const { page, pageSize } = getQueryPagination(req);
    if (!userReceiveRequestId)
      return res.send("Please give your userReceiveRequestId.");
    const responses = await getAllMyPendingAcceptFriendRequest(
      userReceiveRequestId,
      { page, pageSize },
    );
    if (responses?.error) {
      return res.status(500).json({
        code: 500,
        message: "Error",
        error: {
          code: (responses?.error as any)?.["gqlStatus"],
          description: (responses?.error as any)?.["gqlStatusDescription"],
        },
        data: null,
        query: null,
        metadata: null,
      });
    }
    return res.status(200).json({
      status: 200,
      message: "Success",
      error: null,
      query: responses?.summary,
      data: { records: responses?.records },
      metadata: responses?.metadata,
    });
  },
);

app.post("/social/friend/add", async (req: Request, res: Response) => {
  const { userSendRequestId = "", userReceiveRequestId = "" } = req.body || {};
  if (!userSendRequestId && !userReceiveRequestId) {
    return res.send("Give me userSendRequestId & userReceiveRequestId.");
  }
  const responses = await requestFriend({
    userReceiveRequestId,
    userSendRequestId,
  });
  if (responses?.error) {
    return res.status(500).json({
      code: 500,
      message: "Error",
      error: {
        code: (responses?.error as any)?.["gqlStatus"],
        description: (responses?.error as any)?.["gqlStatusDescription"],
      },
      data: null,
      query: null,
      metadata: null,
    });
  }
  return res.status(200).json({
    status: 200,
    message: "Success",
    error: null,
    query: responses?.summary,
    data: responses?.records,
    metadata: null,
  });
});

app.post("/social/friend/mutual", async (req: Request, res: Response) => {
  const { myId = "", myFriendId = "" } = req.body || {};
  const { page, pageSize } = getQueryPagination(req);
  if (!myId && !myFriendId) return res.send("Give me myId & myFriendId.");
  const responses = await getMutualFriends(
    { myId, myFriendId },
    { page, pageSize },
  );
  if (responses?.error) {
    return res.status(500).json({
      code: 500,
      message: "Error",
      error: {
        code: (responses?.error as any)?.["gqlStatus"],
        description: (responses?.error as any)?.["gqlStatusDescription"],
      },
      data: null,
      query: null,
      metadata: null,
    });
  }
  return res.status(200).json({
    status: 200,
    message: "Success",
    error: null,
    data: responses,
    query: responses?.summary,
    metadata: responses?.metadata,
  });
});

app.post("/social/friend/accept", async (req: Request, res: Response) => {
  const { userSendRequestId = "", userAcceptRequestId = "" } = req.body || {};
  if (!userSendRequestId && !userAcceptRequestId) {
    return res.send("Give me userSendRequestId & userAcceptRequestId.");
  }
  const responses = await acceptFriendRequest({
    userSendRequestId,
    userAcceptRequestId,
  });
  if (responses?.error) {
    return res.status(500).json({
      code: 500,
      message: "Error",
      error: {
        code: (responses?.error as any)?.["gqlStatus"],
        description: (responses?.error as any)?.["gqlStatusDescription"],
      },
      data: null,
      query: null,
      metadata: null,
    });
  }
  return res.status(200).json({
    status: 200,
    message: "Success",
    error: null,
    data: responses,
    query: responses?.summary,
    metadata: null,
  });
});

app.post(
  "/social/friend/pending-request",
  async (req: Request, res: Response) => {
    const { userSendRequestId = "" } = req.body || {};
    const { page, pageSize } = getQueryPagination(req);
    if (!userSendRequestId) return res.send("Give me userSendRequestId.");
    const responses = await getAllMyPendingFriendSentRequest(
      userSendRequestId,
      { page, pageSize },
    );
    if (responses?.error) {
      return res.status(500).json({
        code: 500,
        message: "Error",
        error: {
          code: (responses?.error as any)?.["gqlStatus"],
          description: (responses?.error as any)?.["gqlStatusDescription"],
        },
        data: null,
        query: null,
        metadata: null,
      });
    }
    return res.status(200).json({
      status: 200,
      message: "Success",
      error: null,
      data: responses,
      query: responses?.summary,
      metadata: responses?.metadata,
    });
  },
);

app.post("/social/friend/my-friend", async (req: Request, res: Response) => {
  const { userId = "" } = req.body || {};
  const { page, pageSize } = getQueryPagination(req);
  if (!userId) return res.send("Give userId.");
  const responses = await getAllMyfriends(userId, { page, pageSize });
  if (responses?.error) {
    return res.status(500).json({
      code: 500,
      message: "Error",
      error: {
        code: (responses?.error as any)?.["gqlStatus"],
        description: (responses?.error as any)?.["gqlStatusDescription"],
      },
      data: null,
      query: null,
      metadata: null,
    });
  }
  return res.status(200).json({
    status: 200,
    message: "Success",
    data: responses,
    error: null,
    query: responses?.summary,
    metadata: responses?.metadata,
  });
});

app.post(
  "/social/friend/my-friend/blocked",
  async (req: Request, res: Response) => {
    const { userId = "" } = req.body || {};
    const { page, pageSize } = getQueryPagination(req);
    if (!userId) return res.send("Give userId.");
    const responses = await getAllMyfriends(userId, { page, pageSize }, true);
    if (responses?.error) {
      return res.status(500).json({
        code: 500,
        message: "Error",
        error: {
          code: (responses?.error as any)?.["gqlStatus"],
          description: (responses?.error as any)?.["gqlStatusDescription"],
        },
        data: null,
        query: null,
        metadata: null,
      });
    }
    return res.status(200).json({
      status: 200,
      message: "Success",
      error: null,
      data: responses,
      query: responses?.summary,
      metadata: responses?.metadata,
    });
  },
);

app.post("/social/friend/block-friend", async (req: Request, res: Response) => {
  const { myId = "", myFriendId = "" } = req.body || {};
  if (!myId && !myFriendId) return res.send("Give myId & myFriendId.");
  const responses = await blockFriend({
    userRequestBlockId: myId,
    useGetBlockedId: myFriendId,
  });
  if (responses?.error) {
    return res.status(500).json({
      code: 500,
      message: "Error",
      error: {
        code: (responses?.error as any)?.["gqlStatus"],
        description: (responses?.error as any)?.["gqlStatusDescription"],
      },
      data: null,
      query: null,
      metadata: null,
    });
  }
  return res.status(200).json({
    status: 200,
    message: "Success",
    error: null,
    data: responses?.records,
    query: responses?.summary,
    metadata: responses?.metadata,
  });
});

app.post("/social/friend/un-friend", async (req: Request, res: Response) => {
  const { myId = "", myFriendId = "" } = req.body || {};
  if (!myId && !myFriendId) return res.send("Give myId & myFriendId.");
  const responses = await unFriend({ myId, myFriendId });
  if (responses?.error) {
    return res.status(500).json({
      code: 500,
      message: "Error",
      error: {
        code: (responses?.error as any)?.["gqlStatus"],
        description: (responses?.error as any)?.["gqlStatusDescription"],
      },
      data: null,
      query: null,
      metadata: null,
    });
  }
  return res.status(200).json({
    status: 200,
    message: "Success",
    error: null,
    data: responses?.records,
    query: responses?.summary,
    metadata: responses?.metadata,
  });
});

app.post(
  "/social/friend/reject-friend",
  async (req: Request, res: Response) => {
    const { userRejectId = "", userRequestId = "" } = req.body || {};
    if (!userRejectId && !userRequestId) {
      return res.send("Give userRejectId & userRequestId.");
    }
    const responses = await rejectFriend({ userRejectId, userRequestId });
    if (responses?.error) {
      return res.status(500).json({
        code: 500,
        message: "Error",
        error: {
          code: (responses?.error as any)?.["gqlStatus"],
          description: (responses?.error as any)?.["gqlStatusDescription"],
        },
        data: null,
        query: null,
        metadata: null,
      });
    }
    return res.status(200).json({
      status: 200,
      message: "Success",
      error: null,
      data: responses?.records,
      query: responses?.summary,
      metadata: responses?.metadata,
    });
  },
);

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
