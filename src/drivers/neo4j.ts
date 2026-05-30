import neo4j, { type Driver } from "neo4j-driver";
import { NEO4J_CONF } from "../config";

let neoGraph: Driver;

const initNeo4JDriver = async () => {
  neoGraph = neo4j.driver(
    NEO4J_CONF.URL,
    neo4j.auth.basic(NEO4J_CONF.USERNAME, NEO4J_CONF.PASSWORD),
  );
  try {
    await neoGraph.verifyConnectivity();
    const serverInfo = await neoGraph.getServerInfo();
    console.info(serverInfo);
  } catch (error) {
    console.error("❌ Connection failed:", error);
  }
};

const getNeo4jSession = () => {
  return neoGraph.session();
};

const closeNeo4jGraphConnection = async () => {
  await neoGraph.close();
};

process.on("exit", async () => {
  await closeNeo4jGraphConnection();
});

export {
  initNeo4JDriver,
  closeNeo4jGraphConnection,
  getNeo4jSession,
  neoGraph,
};
