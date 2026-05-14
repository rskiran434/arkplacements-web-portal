const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");

const root = __dirname;
const port = Number(process.env.PORT || 3000);
const jobsPath = path.join(root, "data", "jobs.json");
const jobsBackend = String(process.env.JOBS_BACKEND || "").toLowerCase();
const dynamoJobsTable = process.env.DYNAMODB_JOBS_TABLE || "";
const useDynamoJobs = jobsBackend === "dynamodb" || Boolean(dynamoJobsTable);
const adminEmail = process.env.ADMIN_EMAIL || "admin@arkplacements.com";
const adminPassword = process.env.ADMIN_PASSWORD || "admin123";
const adminToken = process.env.ADMIN_TOKEN || "ark-admin-demo-token";
let dynamoDocumentClient;
let dynamoCommands;

const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

const send = (res, status, body, type = "text/plain; charset=utf-8") => {
  res.writeHead(status, {
    "Content-Type": type,
    "Cache-Control": "no-store"
  });
  res.end(body);
};

const readJsonBody = async (req) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
};

const createId = () => `job-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const normalizeJob = (job) => ({
  id: job.id || createId(),
  title: String(job.title || "Open role").trim(),
  meta: String(job.meta || "New opening").trim(),
  type: String(job.type || "Active").trim(),
  description: String(job.description || job.meta || "New opening available through arkplacements.").trim(),
  postedAt: job.postedAt || new Date().toISOString(),
  initials: String(job.initials || String(job.title || "AR").slice(0, 2)).trim().slice(0, 3).toUpperCase(),
  match: Math.max(0, Math.min(Number(job.match) || 70, 100)),
  tone: String(job.tone || "default").trim()
});

const readJobsData = async () => {
  if (useDynamoJobs) return readDynamoJobsData();

  const file = await fs.readFile(jobsPath, "utf8");
  const data = JSON.parse(file);
  return {
    updatedAt: data.updatedAt || new Date().toISOString(),
    jobs: Array.isArray(data.jobs) ? data.jobs.map(normalizeJob) : []
  };
};

const writeJobsData = async (jobs) => {
  if (useDynamoJobs) return writeDynamoJobsData(jobs);

  const data = {
    updatedAt: new Date().toISOString(),
    jobs: jobs.map(normalizeJob)
  };
  await fs.writeFile(jobsPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  return data;
};

const getDynamoJobsTable = () => {
  if (!dynamoJobsTable) {
    throw new Error("DYNAMODB_JOBS_TABLE is required when DynamoDB is enabled.");
  }
  return dynamoJobsTable;
};

const getDynamoClient = () => {
  if (dynamoDocumentClient && dynamoCommands) {
    return { docClient: dynamoDocumentClient, commands: dynamoCommands };
  }

  const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
  const { DynamoDBDocumentClient, DeleteCommand, PutCommand, ScanCommand } = require("@aws-sdk/lib-dynamodb");
  const clientConfig = process.env.AWS_REGION ? { region: process.env.AWS_REGION } : {};

  dynamoDocumentClient = DynamoDBDocumentClient.from(new DynamoDBClient(clientConfig));
  dynamoCommands = { DeleteCommand, PutCommand, ScanCommand };

  return { docClient: dynamoDocumentClient, commands: dynamoCommands };
};

const readDynamoJobsData = async () => {
  const { docClient, commands } = getDynamoClient();
  const tableName = getDynamoJobsTable();
  const jobs = [];
  let ExclusiveStartKey;

  do {
    const result = await docClient.send(new commands.ScanCommand({
      TableName: tableName,
      ExclusiveStartKey
    }));
    jobs.push(...(result.Items || []));
    ExclusiveStartKey = result.LastEvaluatedKey;
  } while (ExclusiveStartKey);

  return {
    updatedAt: new Date().toISOString(),
    jobs: jobs
      .map(normalizeJob)
      .sort((first, second) => new Date(second.postedAt).getTime() - new Date(first.postedAt).getTime())
  };
};

const writeDynamoJobsData = async (jobs) => {
  const { docClient, commands } = getDynamoClient();
  const tableName = getDynamoJobsTable();
  const normalizedJobs = jobs.map(normalizeJob);

  await Promise.all(normalizedJobs.map((job) => docClient.send(new commands.PutCommand({
    TableName: tableName,
    Item: job
  }))));

  return {
    updatedAt: new Date().toISOString(),
    jobs: normalizedJobs.sort((first, second) => new Date(second.postedAt).getTime() - new Date(first.postedAt).getTime())
  };
};

const deleteDynamoJob = async (id) => {
  const { docClient, commands } = getDynamoClient();
  await docClient.send(new commands.DeleteCommand({
    TableName: getDynamoJobsTable(),
    Key: { id }
  }));
};

const isAdminRequest = (req) => req.headers["x-admin-token"] === adminToken;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname === "/api/talent-pipeline" || url.pathname === "/api/jobs") {
    try {
      send(res, 200, JSON.stringify(await readJobsData()), "application/json; charset=utf-8");
    } catch {
      send(res, 500, JSON.stringify({ jobs: [] }), "application/json; charset=utf-8");
    }
    return;
  }

  if (url.pathname === "/api/admin/login" && req.method === "POST") {
    try {
      const body = await readJsonBody(req);
      if (body.email === adminEmail && body.password === adminPassword) {
        send(res, 200, JSON.stringify({ token: adminToken }), "application/json; charset=utf-8");
      } else {
        send(res, 401, JSON.stringify({ error: "Invalid admin login" }), "application/json; charset=utf-8");
      }
    } catch {
      send(res, 400, JSON.stringify({ error: "Invalid request" }), "application/json; charset=utf-8");
    }
    return;
  }

  if (url.pathname === "/api/admin/jobs" && req.method === "POST") {
    if (!isAdminRequest(req)) {
      send(res, 401, JSON.stringify({ error: "Unauthorized" }), "application/json; charset=utf-8");
      return;
    }

    try {
      const data = await readJobsData();
      const job = normalizeJob(await readJsonBody(req));
      const updated = await writeJobsData([job, ...data.jobs]);
      send(res, 201, JSON.stringify(updated), "application/json; charset=utf-8");
    } catch {
      send(res, 400, JSON.stringify({ error: "Could not create job" }), "application/json; charset=utf-8");
    }
    return;
  }

  const adminJobMatch = url.pathname.match(/^\/api\/admin\/jobs\/([^/]+)$/);
  if (adminJobMatch && (req.method === "PUT" || req.method === "DELETE")) {
    if (!isAdminRequest(req)) {
      send(res, 401, JSON.stringify({ error: "Unauthorized" }), "application/json; charset=utf-8");
      return;
    }

    try {
      const data = await readJobsData();
      const id = decodeURIComponent(adminJobMatch[1]);
      let jobs;

      if (req.method === "DELETE") {
        jobs = data.jobs.filter((job) => job.id !== id);
        if (useDynamoJobs) await deleteDynamoJob(id);
      } else {
        const body = await readJsonBody(req);
        jobs = data.jobs.map((job) => job.id === id ? normalizeJob({ ...job, ...body, id }) : job);
      }

      const updated = await writeJobsData(jobs);
      send(res, 200, JSON.stringify(updated), "application/json; charset=utf-8");
    } catch {
      send(res, 400, JSON.stringify({ error: "Could not update jobs" }), "application/json; charset=utf-8");
    }
    return;
  }

  const requestedPath = url.pathname === "/" ? "/index.html" : url.pathname;
  const safePath = path.normalize(decodeURIComponent(requestedPath)).replace(/^([/\\])+/, "");
  const filePath = path.resolve(root, safePath);

  if (!filePath.startsWith(root + path.sep) && filePath !== root) {
    send(res, 403, "Forbidden");
    return;
  }

  try {
    const file = await fs.readFile(filePath);
    send(res, 200, file, contentTypes[path.extname(filePath)] || "application/octet-stream");
  } catch {
    send(res, 404, "Not found");
  }
});

server.listen(port, () => {
  if (process.stdout.isTTY) {
    console.log(`arkplacements running at http://localhost:${port}`);
  }
});
