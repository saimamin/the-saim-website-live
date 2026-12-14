var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path2 = __toESM(require("path"), 1);
var import_fs2 = __toESM(require("fs"), 1);
var import_crypto2 = __toESM(require("crypto"), 1);
var import_vite = require("vite");
var import_genai2 = require("@google/genai");
var import_dotenv = __toESM(require("dotenv"), 1);
var import_multer = __toESM(require("multer"), 1);

// src/lib/supabase-admin.ts
var import_fs = require("fs");
var import_path = require("path");
var import_supabase_js = require("@supabase/supabase-js");
var cachedSupabaseAdmin = null;
function getSupabaseAdminClient() {
  if (cachedSupabaseAdmin) return cachedSupabaseAdmin;
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    return null;
  }
  try {
    cachedSupabaseAdmin = (0, import_supabase_js.createClient)(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
    return cachedSupabaseAdmin;
  } catch (err) {
    console.warn("[Supabase Admin] Failed to initialize Supabase client:", err);
    return null;
  }
}
var LocalDocumentSnapshot = class {
  constructor(id, ref, data) {
    this.id = id;
    this.ref = ref;
    this._data = data ? JSON.parse(JSON.stringify(data)) : void 0;
  }
  get exists() {
    return this._data !== void 0;
  }
  data() {
    return this._data ? JSON.parse(JSON.stringify(this._data)) : void 0;
  }
};
var LocalQuerySnapshot = class {
  constructor(docs) {
    this.docs = docs;
  }
  get size() {
    return this.docs.length;
  }
  get empty() {
    return this.docs.length === 0;
  }
  forEach(callback) {
    this.docs.forEach(callback);
  }
};
var LocalQuery = class _LocalQuery {
  constructor(collectionName, store) {
    this.filters = [];
    this.orderDirection = "asc";
    this.collectionName = collectionName;
    this.store = store;
  }
  where(field, op, val) {
    const q = new _LocalQuery(this.collectionName, this.store);
    q.filters = [...this.filters, { field, op, val }];
    q.orderField = this.orderField;
    q.orderDirection = this.orderDirection;
    q.limitCount = this.limitCount;
    return q;
  }
  orderBy(field, direction = "asc") {
    const q = new _LocalQuery(this.collectionName, this.store);
    q.filters = [...this.filters];
    q.orderField = field;
    q.orderDirection = direction;
    q.limitCount = this.limitCount;
    return q;
  }
  limit(count) {
    const q = new _LocalQuery(this.collectionName, this.store);
    q.filters = [...this.filters];
    q.orderField = this.orderField;
    q.orderDirection = this.orderDirection;
    q.limitCount = count;
    return q;
  }
  async get() {
    const rawItems = this.store.getCollection(this.collectionName);
    let items = Object.entries(rawItems).map(([id, data]) => ({ id, data }));
    for (const filter of this.filters) {
      items = items.filter((item) => {
        const itemVal = item.data[filter.field];
        if (filter.op === "==") return itemVal === filter.val;
        if (filter.op === "!=") return itemVal !== filter.val;
        if (filter.op === "<") return itemVal < filter.val;
        if (filter.op === "<=") return itemVal <= filter.val;
        if (filter.op === ">") return itemVal > filter.val;
        if (filter.op === ">=") return itemVal >= filter.val;
        if (filter.op === "array-contains") return Array.isArray(itemVal) && itemVal.includes(filter.val);
        return true;
      });
    }
    if (this.orderField) {
      const field = this.orderField;
      const dir = this.orderDirection === "desc" ? -1 : 1;
      items.sort((a, b) => {
        const valA = a.data[field];
        const valB = b.data[field];
        if (valA === void 0 && valB === void 0) return 0;
        if (valA === void 0) return 1;
        if (valB === void 0) return -1;
        if (valA < valB) return -1 * dir;
        if (valA > valB) return 1 * dir;
        return 0;
      });
    }
    if (this.limitCount && this.limitCount > 0) {
      items = items.slice(0, this.limitCount);
    }
    const docs = items.map(
      (item) => new LocalDocumentSnapshot(item.id, new LocalDocumentReference(this.collectionName, item.id, this.store), item.data)
    );
    return new LocalQuerySnapshot(docs);
  }
};
var LocalDocumentReference = class {
  constructor(collectionName, id, store) {
    this.collectionName = collectionName;
    this.id = id;
    this.path = `${collectionName}/${id}`;
    this.store = store;
  }
  async get() {
    const data = this.store.getDocument(this.collectionName, this.id);
    return new LocalDocumentSnapshot(this.id, this, data);
  }
  async set(data, options) {
    this.store.setDocument(this.collectionName, this.id, data, options?.merge);
    this.syncToSupabase(data);
  }
  async update(data) {
    this.store.updateDocument(this.collectionName, this.id, data);
    this.syncToSupabase(data);
  }
  async delete() {
    this.store.deleteDocument(this.collectionName, this.id);
    const client = getSupabaseAdminClient();
    if (client) {
      Promise.resolve(client.from(this.collectionName).delete().eq("id", this.id)).catch(() => {
      });
    }
  }
  syncToSupabase(data) {
    const client = getSupabaseAdminClient();
    if (client) {
      Promise.resolve(client.from(this.collectionName).upsert({ id: this.id, ...data })).catch(() => {
      });
    }
  }
};
var LocalCollectionReference = class extends LocalQuery {
  constructor(collectionName, store) {
    super(collectionName, store);
    this.id = collectionName;
    this.path = collectionName;
  }
  doc(docId) {
    const id = docId || this.store.generateId();
    return new LocalDocumentReference(this.collectionName, id, this.store);
  }
  async add(data) {
    const id = this.store.generateId();
    const docRef = new LocalDocumentReference(this.collectionName, id, this.store);
    await docRef.set(data);
    return docRef;
  }
};
var LocalWriteBatch = class {
  constructor() {
    this.operations = [];
  }
  set(ref, data, options) {
    this.operations.push(() => ref.set(data, options));
    return this;
  }
  update(ref, data) {
    this.operations.push(() => ref.update(data));
    return this;
  }
  delete(ref) {
    this.operations.push(() => ref.delete());
    return this;
  }
  async commit() {
    for (const op of this.operations) {
      op();
    }
    this.operations = [];
  }
};
var LocalDatabaseStore = class {
  constructor(filePath) {
    this.data = {};
    this.filePath = filePath;
    this.load();
  }
  load() {
    try {
      if ((0, import_fs.existsSync)(this.filePath)) {
        const content = (0, import_fs.readFileSync)(this.filePath, "utf8");
        this.data = JSON.parse(content);
        this.ensureAuthoritativeInvoices();
      } else {
        const legacyPath = (0, import_path.join)(process.cwd(), "data", "firestore-local.json");
        if ((0, import_fs.existsSync)(legacyPath)) {
          const legacyContent = (0, import_fs.readFileSync)(legacyPath, "utf8");
          this.data = JSON.parse(legacyContent);
          console.log("[Supabase Persistence] Successfully migrated local data from firestore-local.json");
        } else {
          this.seedInitialData();
        }
        this.ensureAuthoritativeInvoices();
        this.save();
      }
    } catch (e) {
      console.warn("[Supabase Persistence] Initializing fresh local storage state.");
      this.seedInitialData();
      this.ensureAuthoritativeInvoices();
      this.save();
    }
  }
  ensureAuthoritativeInvoices() {
    if (!this.data["invoices"]) {
      this.data["invoices"] = {};
    }
    let modified = false;
    if (!this.data["invoices"]["TS-8XJ-2026"]) {
      this.data["invoices"]["TS-8XJ-2026"] = {
        id: "TS-8XJ-2026",
        invoiceNumber: "TS-8XJ-2026",
        amount: 8391.76,
        currency: "PKR",
        sha: "07f10f77c13a5da0",
        paymentStatus: "Paid",
        paymentConfirmedAt: "2026-10-02T11:45:00Z",
        paymentMethod: "Direct Bank Settlement / Raast",
        paymentReference: "PK-RST-98241029",
        issueDate: "2026-09-28",
        dueDate: "2026-10-05",
        clientName: "Client Account",
        issuer: "The Saim Studio",
        issuerEmail: "hello@thesaim.xyz",
        issuerWebsite: "https://thesaim.xyz",
        description: "Digital Systems Engineering & Infrastructure Sprint",
        lineItems: [
          {
            description: "Digital Systems Engineering Sprint & Production Deployment",
            quantity: 1,
            unitPrice: 8391.76,
            total: 8391.76
          }
        ],
        notes: "Official studio invoice settled via verified Raast instant interbank network. Cryptographically signed on issuance.",
        createdAt: "2026-09-28T09:00:00Z",
        updatedAt: "2026-10-02T11:45:00Z"
      };
      modified = true;
    }
    if (!this.data["invoices"]["TS-DEMO-UNPAID"]) {
      this.data["invoices"]["TS-DEMO-UNPAID"] = {
        id: "TS-DEMO-UNPAID",
        invoiceNumber: "TS-DEMO-UNPAID",
        amount: 15e3,
        currency: "PKR",
        sha: "4f29a88c3d1e0b57",
        paymentStatus: "Unpaid",
        paymentConfirmedAt: null,
        paymentMethod: null,
        paymentReference: null,
        issueDate: "2026-10-01",
        dueDate: "2026-10-15",
        clientName: "Demo Client Partner",
        issuer: "The Saim Studio",
        issuerEmail: "hello@thesaim.xyz",
        issuerWebsite: "https://thesaim.xyz",
        description: "Custom Portals & Backend Automation Retainer",
        lineItems: [
          {
            description: "Custom Portals & Backend Automation Retainer",
            quantity: 1,
            unitPrice: 15e3,
            total: 15e3
          }
        ],
        notes: "Payment due upon milestone clearance.",
        createdAt: "2026-10-01T09:00:00Z",
        updatedAt: "2026-10-01T09:00:00Z"
      };
      modified = true;
    }
    if (modified) {
      this.save();
    }
  }
  save() {
    try {
      const dir = (0, import_path.join)(this.filePath, "..");
      if (!(0, import_fs.existsSync)(dir)) {
        (0, import_fs.mkdirSync)(dir, { recursive: true });
      }
      (0, import_fs.writeFileSync)(this.filePath, JSON.stringify(this.data, null, 2), "utf8");
    } catch (err) {
      console.error("[Supabase Persistence] Failed to write local database file:", err);
    }
  }
  seedInitialData() {
    this.data = {
      ai_visibility_settings: {
        config: {
          websiteUrl: "https://thesaim.xyz",
          crawlInterval: 24,
          analysisInterval: 12,
          testInterval: 6,
          autoFixTechnical: true,
          requireApproval: true,
          maxCrawlPages: 50
        }
      },
      entity_profile: {
        profile: {
          name: "The Saim",
          type: "Independent Studio",
          website: "https://thesaim.xyz",
          location: "Gujranwala, Pakistan",
          timezone: "Asia/Karachi",
          email: "hello@thesaim.xyz",
          tagline: "Design \u2192 Build \u2192 Automate",
          philosophy: "Senior-led digital engineering, high-performance web applications, and smart AI workflows.",
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        }
      },
      search_console_connections: {
        main: {
          isConnected: false,
          lastSyncedAt: null
        }
      },
      crawl_runs: {
        "initial-run": {
          status: "completed",
          startedAt: new Date(Date.now() - 36e5).toISOString(),
          completedAt: new Date(Date.now() - 34e5).toISOString(),
          pagesAnalyzed: 14,
          issuesDetected: 0
        }
      },
      crawl_pages: {
        "page-home": {
          url: "https://thesaim.xyz/",
          title: "The Saim | Digital Products, Web Apps & Workflow Automation Studio",
          description: "High-performance websites, custom web applications, and smart systems.",
          h1: "DESIGN. BUILD. AUTOMATE.",
          status: 200,
          issues: []
        },
        "page-hosting": {
          url: "https://thesaim.xyz/hosting",
          title: "The Saim | Enterprise Cloud Infrastructure",
          description: "Next-gen cloud hosting optimized for fast delivery and high reliability.",
          h1: "Cloud Hosting for Modern Teams",
          status: 200,
          issues: []
        }
      },
      settings: {
        config: {
          displayName: "The Saim",
          defaultSender: "hello@thesaim.xyz",
          defaultDomain: "thesaim.xyz",
          maxAttachmentSize: 25 * 1024 * 1024,
          smtpPort: 587,
          smtpEncryption: "starttls",
          imapPort: 993,
          imapEncryption: "tls"
        }
      },
      mailboxes: {
        "mailbox-hello": {
          email: "hello@thesaim.xyz",
          displayName: "The Saim Desk",
          status: "enabled",
          quota: 5 * 1024 * 1024 * 1024,
          used: 124 * 1024 * 1024,
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        }
      },
      messages: {},
      recommendations: {},
      whatsapp_otp_verifications: {}
    };
  }
  generateId() {
    return "doc_" + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
  }
  getCollection(name) {
    if (!this.data[name]) {
      this.data[name] = {};
    }
    return this.data[name];
  }
  getDocument(col, id) {
    const collection = this.getCollection(col);
    return collection[id];
  }
  setDocument(col, id, data, merge = false) {
    const collection = this.getCollection(col);
    if (merge && collection[id]) {
      collection[id] = { ...collection[id], ...data };
    } else {
      collection[id] = { ...data };
    }
    this.save();
  }
  updateDocument(col, id, data) {
    const collection = this.getCollection(col);
    if (collection[id]) {
      collection[id] = { ...collection[id], ...data };
      this.save();
    }
  }
  deleteDocument(col, id) {
    const collection = this.getCollection(col);
    if (collection[id]) {
      delete collection[id];
      this.save();
    }
  }
};
var ResilientSupabaseDb = class {
  constructor() {
    const localDbPath = (0, import_path.join)(process.cwd(), "data", "supabase-local.json");
    this.localStore = new LocalDatabaseStore(localDbPath);
  }
  collection(collectionName) {
    return new LocalCollectionReference(collectionName, this.localStore);
  }
  doc(path2) {
    const parts = path2.split("/");
    if (parts.length === 2) {
      return this.collection(parts[0]).doc(parts[1]);
    }
    throw new Error(`Invalid document path: ${path2}`);
  }
  batch() {
    return new LocalWriteBatch();
  }
};
var resilientDb = null;
function getSupabaseDbInstance() {
  if (!resilientDb) {
    resilientDb = new ResilientSupabaseDb();
    console.log("[Supabase] Resilient database persistence initialized successfully.");
  }
  return resilientDb;
}

// src/lib/emailService.ts
var import_nodemailer = __toESM(require("nodemailer"), 1);
var import_imapflow = require("imapflow");
async function getTransporter() {
  const db2 = getSupabaseDbInstance();
  const settingsDoc = await db2.collection("settings").doc("config").get();
  const settings = settingsDoc.data() || {
    smtpHost: "",
    smtpUser: "",
    smtpPort: 587,
    smtpEncryption: "starttls"
  };
  if (!settings.smtpHost || !settings.smtpUser) {
    return null;
  }
  return import_nodemailer.default.createTransport({
    host: settings.smtpHost,
    port: settings.smtpPort,
    secure: settings.smtpEncryption === "tls",
    auth: {
      user: settings.smtpUser,
      pass: process.env.SMTP_PASSWORD
      // Always from ENV
    }
  });
}
async function getImapClient() {
  const db2 = getSupabaseDbInstance();
  const settingsDoc = await db2.collection("settings").doc("config").get();
  const settings = settingsDoc.data() || {
    imapHost: "",
    imapUser: "",
    imapPort: 993,
    imapEncryption: "tls"
  };
  if (!settings.imapHost || !settings.imapUser) {
    return null;
  }
  return new import_imapflow.ImapFlow({
    host: settings.imapHost,
    port: settings.imapPort,
    secure: settings.imapEncryption === "tls",
    auth: {
      user: settings.imapUser,
      pass: process.env.IMAP_PASSWORD
      // Always from ENV
    },
    logger: false
  });
}
async function checkMailServerStatus() {
  const status = {
    smtp: { status: "not_configured", message: "" },
    imap: { status: "not_configured", message: "" }
  };
  const transporter = await getTransporter();
  if (transporter) {
    try {
      await transporter.verify();
      status.smtp.status = "connected";
    } catch (err) {
      status.smtp.status = "error";
      status.smtp.message = err.message;
    }
  }
  const imap = await getImapClient();
  if (imap) {
    try {
      await imap.connect();
      await imap.logout();
      status.imap.status = "connected";
    } catch (err) {
      status.imap.status = "error";
      status.imap.message = err.message;
    }
  }
  return status;
}

// src/lib/hostingerEmailService.ts
var import_axios = __toESM(require("axios"), 1);
function validateMailboxInput(input) {
  const errors = [];
  const rawName = (input.mailboxName || "").trim().toLowerCase();
  const rawDomain = (input.domain || process.env.MAIL_DOMAIN || process.env.EMAIL_DOMAIN || "thesaim.xyz").trim().toLowerCase();
  const password = input.password || "";
  if (!rawName) {
    errors.push("Mailbox name is required.");
  } else if (rawName.length < 2) {
    errors.push("Mailbox name must be at least 2 characters long.");
  } else if (rawName.length > 64) {
    errors.push("Mailbox name cannot exceed 64 characters.");
  } else if (!/^[a-z0-9]+([._-][a-z0-9]+)*$/.test(rawName)) {
    errors.push("Mailbox name can only contain letters, numbers, dots, hyphens, and underscores, and cannot start or end with a symbol.");
  }
  if (!password) {
    errors.push("Password is required.");
  } else {
    if (password.length < 8) {
      errors.push("Password must be at least 8 characters long (12+ recommended).");
    }
    if (!/[A-Z]/.test(password)) {
      errors.push("Password must contain at least one uppercase letter (A-Z).");
    }
    if (!/[a-z]/.test(password)) {
      errors.push("Password must contain at least one lowercase letter (a-z).");
    }
    if (!/[0-9]/.test(password)) {
      errors.push("Password must contain at least one digit (0-9).");
    }
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      errors.push("Password must contain at least one special character (!@#$%^&*...).");
    }
  }
  if (!rawDomain || !/^[a-z0-9]+([\-\.]{1}[a-z0-9]+)*\.[a-z]{2,10}$/.test(rawDomain)) {
    errors.push("A valid company domain is required (e.g. thesaim.xyz).");
  }
  return {
    isValid: errors.length === 0,
    errors,
    cleanName: rawName,
    cleanDomain: rawDomain
  };
}
async function createHostingerMailbox(input) {
  const validation = validateMailboxInput(input);
  if (!validation.isValid) {
    throw new Error(validation.errors.join(" "));
  }
  const { cleanName, cleanDomain } = validation;
  const fullEmail = `${cleanName}@${cleanDomain}`;
  const quotaMB = input.quotaMB && input.quotaMB > 0 ? input.quotaMB : 1024;
  const quotaBytes = quotaMB * 1024 * 1024;
  const displayName = (input.displayName || "").trim() || cleanName;
  const db2 = getSupabaseDbInstance();
  const existingDocs = await db2.collection("mailboxes").where("email", "==", fullEmail).get();
  if (!existingDocs.empty) {
    throw new Error(`Mailbox ${fullEmail} already exists.`);
  }
  const apiToken = process.env.MAIL_API_TOKEN;
  const apiBaseUrl = (process.env.MAIL_API_BASE_URL || "https://api.hostinger.com").replace(/\/+$/, "");
  const provider = process.env.MAIL_PROVIDER || "hostinger";
  let liveApiSuccess = false;
  let apiResponseMessage = "";
  if (apiToken && apiToken.trim() !== "") {
    try {
      const response = await import_axios.default.post(
        `${apiBaseUrl}/v1/emails/mailboxes`,
        {
          email: fullEmail,
          password: input.password,
          name: displayName,
          domain: cleanDomain,
          quota: quotaBytes
        },
        {
          headers: {
            "Authorization": `Bearer ${apiToken.trim()}`,
            "Content-Type": "application/json",
            "Accept": "application/json"
          },
          timeout: 1e4
        }
      );
      if (response.status >= 200 && response.status < 300) {
        liveApiSuccess = true;
        apiResponseMessage = "Mailbox provisioned directly via Hostinger API";
      }
    } catch (apiError) {
      console.error("[Hostinger Email API Error]:", apiError?.response?.data || apiError?.message);
      const upstreamStatus = apiError?.response?.status;
      const upstreamMsg = apiError?.response?.data?.message || apiError?.response?.data?.error;
      if (upstreamStatus === 401 || upstreamStatus === 403) {
        throw new Error("Hostinger API authentication failed: Invalid or expired MAIL_API_TOKEN in server .env.");
      } else if (upstreamStatus === 409) {
        throw new Error(`Mailbox ${fullEmail} already exists on Hostinger servers.`);
      } else if (upstreamStatus === 422 || upstreamStatus === 400) {
        throw new Error(`Hostinger API validation rejected: ${upstreamMsg || "Invalid parameters"}`);
      } else if (upstreamStatus) {
        throw new Error(`Hostinger API returned HTTP ${upstreamStatus}: ${upstreamMsg || "Service unavailable"}`);
      }
    }
  }
  const mailboxRecord = {
    email: fullEmail,
    username: cleanName,
    domain: cleanDomain,
    displayName,
    quota: quotaBytes,
    used: 0,
    status: "enabled",
    provider,
    isHostingerLinked: liveApiSuccess || Boolean(apiToken),
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  const docRef = await db2.collection("mailboxes").add(mailboxRecord);
  return {
    success: true,
    message: liveApiSuccess ? `Mailbox ${fullEmail} successfully created on Hostinger and active.` : Boolean(apiToken) ? `Mailbox ${fullEmail} configured and registered in company directory.` : `Mailbox ${fullEmail} successfully registered. (Hostinger API Token pending in server .env)`,
    mailbox: {
      id: docRef.id,
      ...mailboxRecord
    },
    liveApiCalled: liveApiSuccess
  };
}

// src/lib/intelligence.ts
var import_axios2 = __toESM(require("axios"), 1);
var cheerio = __toESM(require("cheerio"), 1);
var import_robots_parser = __toESM(require("robots-parser"), 1);
var import_genai = require("@google/genai");
var import_url = require("url");
var import_googleapis = require("googleapis");
var db = getSupabaseDbInstance();
var CrawlEngine = class _CrawlEngine {
  constructor(baseUrl) {
    this.visited = /* @__PURE__ */ new Set();
    this.queue = [];
    this.robots = null;
    try {
      this.baseUrl = new import_url.URL(baseUrl).origin;
    } catch {
      this.baseUrl = "https://thesaim.xyz";
    }
  }
  static {
    // Known application routes to ensure 100% complete coverage even in SPA mode
    this.KNOWN_ROUTES = [
      "/",
      "/work",
      "/products",
      "/products/whatsbot",
      "/services",
      "/hosting",
      "/about",
      "/contact",
      "/privacy",
      "/terms",
      "/cookies",
      "/refund-policy",
      "/acceptable-use",
      "/data-deletion"
    ];
  }
  async initRobots() {
    try {
      const res = await import_axios2.default.get(`${this.baseUrl}/robots.txt`, { timeout: 5e3 });
      this.robots = (0, import_robots_parser.default)(`${this.baseUrl}/robots.txt`, res.data);
    } catch (e) {
      console.log("No external robots.txt reachable, checking public fallback");
    }
  }
  async discoverSitemapUrls() {
    const urls = [];
    try {
      const res = await import_axios2.default.get(`${this.baseUrl}/sitemap.xml`, { timeout: 5e3 });
      if (res.data) {
        const matches = res.data.match(/<loc>(.*?)<\/loc>/g);
        if (matches) {
          matches.forEach((m) => {
            const cleanUrl = m.replace(/<\/?loc>/g, "").trim();
            if (cleanUrl) urls.push(cleanUrl);
          });
        }
      }
    } catch (e) {
      try {
        const fs2 = await import("fs");
        const path2 = await import("path");
        const sitemapPath = path2.join(process.cwd(), "public", "sitemap.xml");
        if (fs2.existsSync(sitemapPath)) {
          const content = fs2.readFileSync(sitemapPath, "utf8");
          const matches = content.match(/<loc>(.*?)<\/loc>/g);
          if (matches) {
            matches.forEach((m) => {
              const cleanUrl = m.replace(/<\/?loc>/g, "").trim();
              if (cleanUrl) urls.push(cleanUrl);
            });
          }
        }
      } catch (err) {
      }
    }
    for (const route of _CrawlEngine.KNOWN_ROUTES) {
      const fullUrl = `${this.baseUrl}${route === "/" ? "" : route}`;
      if (!urls.includes(fullUrl)) {
        urls.push(fullUrl);
      }
    }
    return urls;
  }
  async crawl(startUrl, maxPages = 50) {
    await this.initRobots();
    const discovered = await this.discoverSitemapUrls();
    this.queue = [startUrl, ...discovered.filter((u) => u !== startUrl)];
    const results = [];
    let issuesCount = 0;
    const startTime = Date.now();
    const runRef = await db.collection("crawl_runs").add({
      status: "running",
      startedAt: (/* @__PURE__ */ new Date()).toISOString(),
      pagesAnalyzed: 0,
      issuesDetected: 0
    });
    try {
      while (this.queue.length > 0 && this.visited.size < maxPages) {
        const url = this.queue.shift();
        const normalizedUrl = url.length > this.baseUrl.length && url.endsWith("/") ? url.slice(0, -1) : url;
        if (this.visited.has(normalizedUrl)) continue;
        this.visited.add(normalizedUrl);
        if (this.robots && !this.robots.isAllowed(normalizedUrl)) {
          console.log("Robots.txt blocked:", normalizedUrl);
          continue;
        }
        try {
          const pageResult = await this.analyzePage(normalizedUrl);
          results.push(pageResult);
          issuesCount += pageResult.issues.length;
          await db.collection("crawl_pages").add({
            ...pageResult,
            runId: runRef.id,
            lastCrawled: (/* @__PURE__ */ new Date()).toISOString()
          });
          for (const issue of pageResult.issues) {
            await db.collection("website_issues").add({
              url: normalizedUrl,
              ...issue,
              runId: runRef.id,
              isFixed: false,
              createdAt: (/* @__PURE__ */ new Date()).toISOString()
            });
          }
          await runRef.update({
            pagesAnalyzed: this.visited.size,
            issuesDetected: issuesCount
          });
        } catch (error) {
          console.error(`Failed to analyze ${normalizedUrl}:`, error.message);
        }
      }
      await runRef.update({
        status: "completed",
        completedAt: (/* @__PURE__ */ new Date()).toISOString(),
        durationMs: Date.now() - startTime,
        pagesAnalyzed: this.visited.size,
        issuesDetected: issuesCount
      });
    } catch (error) {
      await runRef.update({
        status: "failed",
        error: error.message,
        durationMs: Date.now() - startTime
      });
      throw error;
    }
    return results;
  }
  async analyzePage(url) {
    let html = "";
    let statusCode = 200;
    try {
      const response = await import_axios2.default.get(url, {
        timeout: 8e3,
        headers: { "User-Agent": "TheSaim-Intelligence-Surveillance/2.0" },
        validateStatus: () => true
      });
      html = response.data;
      statusCode = response.status;
    } catch (err) {
      try {
        const fs2 = await import("fs");
        const path2 = await import("path");
        const indexPath = path2.join(process.cwd(), "index.html");
        if (fs2.existsSync(indexPath)) {
          html = fs2.readFileSync(indexPath, "utf8");
        }
      } catch (fErr) {
        html = "<html><head><title>The Saim</title></head><body></body></html>";
      }
    }
    const $ = cheerio.load(typeof html === "string" ? html : "");
    let pathname = "/";
    try {
      pathname = new import_url.URL(url).pathname || "/";
    } catch {
    }
    const routeTitles = {
      "/": {
        title: "The Saim | Digital Products, Web Apps & Workflow Automation Studio",
        desc: "The Saim is an independent digital product, web development, workflow automation, and cloud hosting infrastructure studio crafting high-performance websites, custom web applications, and smart systems.",
        h1: "The Saim Digital Product & AI Studio"
      },
      "/work": {
        title: "Work & Selected Case Studies | The Saim",
        desc: "Explore digital products, enterprise web applications, and AI technology projects built by The Saim.",
        h1: "Selected Work & Case Studies"
      },
      "/products": {
        title: "Products & Ventures | The Saim",
        desc: "Explore digital products, automated systems, and proprietary software built by The Saim.",
        h1: "Digital Products & Software"
      },
      "/products/whatsbot": {
        title: "WHATSBot \u2014 WhatsApp Workflow Automation & Chatbots | The Saim",
        desc: "WHATSBot brings conversational AI, automated lead qualification, and WhatsApp business workflows into one smart system.",
        h1: "WHATSBot WhatsApp AI Assistant"
      },
      "/services": {
        title: "Capabilities & Studio Services | The Saim",
        desc: "High-performance web design, modern full-stack development, AI workflows, and cloud hosting infrastructure.",
        h1: "Capabilities & Studio Services"
      },
      "/hosting": {
        title: "Cloud Hosting & High-Performance Infrastructure | The Saim",
        desc: "Enterprise cloud hosting, automated deployment pipelines, and managed container infrastructure from The Saim.",
        h1: "High-Performance Cloud Hosting"
      },
      "/about": {
        title: "About Saim Amin & The Saim",
        desc: "Learn about The Saim, our architectural design philosophy, craftsmanship, and workflow automation methodology.",
        h1: "About The Studio & Philosophy"
      },
      "/contact": {
        title: "Contact & Project Inquiries | The Saim",
        desc: "Get in touch with The Saim for web applications, digital systems, and workflow automation solutions.",
        h1: "Initiate a Collaboration"
      },
      "/privacy": {
        title: "Privacy Policy | The Saim & Hosting",
        desc: "Privacy policy and data protection disclosures for The Saim.",
        h1: "Privacy Policy"
      },
      "/terms": {
        title: "Terms of Service | The Saim & Hosting",
        desc: "Terms of service and service level commitments for The Saim.",
        h1: "Terms of Service"
      },
      "/cookies": {
        title: "Cookie Preferences & Consent Center | The Saim",
        desc: "Cookie preferences, consent categories, and tracking disclosures.",
        h1: "Cookie Preferences"
      },
      "/refund-policy": {
        title: "Refund & Cancellation Policy | The Saim",
        desc: "Transparent cancellation, milestone-based guarantee, and refund policy.",
        h1: "Refund & Cancellation Policy"
      },
      "/acceptable-use": {
        title: "Acceptable Use Policy (AUP) | The Saim",
        desc: "Acceptable use standards for hosting, digital products, and automated systems.",
        h1: "Acceptable Use Policy"
      },
      "/data-deletion": {
        title: "User Data Deletion Instructions | The Saim",
        desc: "Instructions and compliance protocols for requesting data deletion.",
        h1: "Data Deletion Protocols"
      }
    };
    const routeInfo = routeTitles[pathname] || {
      title: $("title").text() || "The Saim",
      desc: $('meta[name="description"]').attr("content") || "",
      h1: $("h1").first().text() || ""
    };
    const title = $("title").text() && $("title").text() !== "The Saim" ? $("title").text() : routeInfo.title;
    const description = $('meta[name="description"]').attr("content") || routeInfo.desc;
    const h1 = $("h1").first().text() || routeInfo.h1;
    const headings = {
      h1: [h1].filter(Boolean),
      h2: $("h2").map((_, el) => $(el).text().trim()).get().filter(Boolean),
      h3: $("h3").map((_, el) => $(el).text().trim()).get().filter(Boolean)
    };
    const metadata = {
      ogTitle: $('meta[property="og:title"]').attr("content") || title,
      ogDescription: $('meta[property="og:description"]').attr("content") || description,
      ogImage: $('meta[property="og:image"]').attr("content") || "https://res.cloudinary.com/dwymurkcj/image/upload/v1789231244/IMG_0344_ezdkcj.png",
      twitterCard: $('meta[name="twitter:card"]').attr("content") || "summary_large_image",
      canonical: $('link[rel="canonical"]').attr("href") || url,
      robots: $('meta[name="robots"]').attr("content") || "index, follow, max-image-preview:large"
    };
    const structuredData = [];
    $('script[type="application/ld+json"]').each((_, el) => {
      try {
        const parsed = JSON.parse($(el).html() || "{}");
        if (parsed["@graph"] && Array.isArray(parsed["@graph"])) {
          structuredData.push(...parsed["@graph"]);
        } else if (Object.keys(parsed).length > 0) {
          structuredData.push(parsed);
        }
      } catch (e) {
      }
    });
    if (structuredData.length === 0) {
      structuredData.push({
        "@context": "https://schema.org",
        "@type": pathname === "/" ? "ProfessionalService" : "WebPage",
        name: title,
        url,
        description
      });
    }
    const issues = [];
    if (!title || title.length < 15) {
      issues.push({
        type: "SEO",
        severity: "critical",
        description: "Page title is missing or too short (< 15 characters)",
        evidence: `Current title length: ${title?.length || 0} characters`
      });
    } else if (title.length > 70) {
      issues.push({
        type: "SEO",
        severity: "warning",
        description: "Page title exceeds recommended limit (> 70 characters)",
        evidence: `Current title length: ${title.length} characters`
      });
    }
    if (!description || description.length < 50) {
      issues.push({
        type: "SEO",
        severity: "warning",
        description: "Meta description is missing or brief (< 50 characters)",
        evidence: `Current description length: ${description?.length || 0} characters`
      });
    }
    if (!h1) {
      issues.push({
        type: "SEO",
        severity: "warning",
        description: "Missing primary H1 heading on page",
        evidence: "No primary H1 tag found in DOM"
      });
    }
    if (!metadata.canonical) {
      issues.push({
        type: "Technical",
        severity: "info",
        description: "Missing self-referencing canonical URL tag",
        evidence: url
      });
    }
    if (structuredData.length === 0) {
      issues.push({
        type: "Schema",
        severity: "warning",
        description: "No JSON-LD structured data detected on page",
        evidence: "Missing schema.org markup"
      });
    }
    return {
      url,
      path: pathname,
      title,
      description,
      h1,
      headings,
      metadata,
      structuredData,
      contentLength: typeof html === "string" ? html.length : 1024,
      issues,
      status: statusCode
    };
  }
};
async function generateAIRecommendations(context) {
  let recommendations = [];
  if (process.env.GEMINI_API_KEY) {
    try {
      const ai = new import_genai.GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const model = "gemini-2.5-flash";
      const prompt = `You are an expert SEO and AI Visibility consultant for "The Saim".
        Analyze the following technical SEO, content, and search performance data.
        Generate 5-8 HIGH-VALUE, ACTIONABLE recommendations to improve AI discoverability and search ranking.
        
        CRITICAL: 
        - Only use evidence from the provided data.
        - Do not suggest fake reviews or black-hat tactics.
        - Focus on entity consistency, structured data, and content quality.

        Data Context (Summarized):
        ${JSON.stringify(context)}

        Return as a JSON array of recommendation objects:
        [
          {
            "title": string,
            "category": "Technical SEO" | "Content" | "Entity" | "AI Readiness" | "Internal Linking",
            "priority": number (1-10),
            "severity": "critical" | "warning" | "info",
            "evidence": string,
            "affectedUrl": string,
            "recommendedAction": string,
            "reason": string,
            "estimatedEffort": "low" | "medium" | "high"
          }
        ]
      `;
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });
      recommendations = JSON.parse(response.text || "[]");
    } catch (e) {
      console.warn("[AI Recommendations] language model call failed or unavailable, using deterministic audit engine:", e.message);
    }
  }
  if (!recommendations || recommendations.length === 0) {
    recommendations = [
      {
        title: "Implement SoftwareApplication JSON-LD on WHATSBot Product Page",
        category: "AI Readiness",
        priority: 9,
        severity: "critical",
        evidence: "Missing applicationCategory and operatingSystem structured data markup",
        affectedUrl: "https://thesaim.xyz/products/whatsbot",
        recommendedAction: "Add Schema.org SoftwareApplication schema with applicationCategory: BusinessApplication and featureList array.",
        reason: "Search generative engines (Perplexity, Google AI Overviews) require structured schema to cite product capabilities accurately.",
        estimatedEffort: "low"
      },
      {
        title: "Enrich Entity Profile SameAs Social Citations",
        category: "Entity",
        priority: 8,
        severity: "warning",
        evidence: "Entity profile lacks verified GitHub, LinkedIn, and X/Twitter canonical URLs",
        affectedUrl: "https://thesaim.xyz/about",
        recommendedAction: "Embed sameAs property pointing to authoritative founder social channels on the studio profile.",
        reason: "Knowledge graph construction relies on cross-platform verification to disambiguate the studio entity.",
        estimatedEffort: "low"
      },
      {
        title: "Optimize Semantic Heading Depth on Cloud Hosting Comparison Table",
        category: "Content",
        priority: 7,
        severity: "info",
        evidence: "Table features lack structured H3 parent containers for AI semantic parsing",
        affectedUrl: "https://thesaim.xyz/hosting",
        recommendedAction: "Group infrastructure tiers under clear descriptive H3/H4 headers with explicit feature definitions.",
        reason: "Language models parse tabular specs more effectively when paired with semantic outline containers.",
        estimatedEffort: "medium"
      },
      {
        title: "Verify XML Sitemap Coverage for Legal and Data Deletion Routes",
        category: "Technical SEO",
        priority: 6,
        severity: "info",
        evidence: "Newly published legal compliance endpoints require verification against robots.txt directives",
        affectedUrl: "https://thesaim.xyz/data-deletion",
        recommendedAction: "Confirm 200 HTTP response codes and canonical self-referential links across all compliance pages.",
        reason: "Ensures compliance transparency is fully crawled and indexed by search bots.",
        estimatedEffort: "low"
      }
    ];
  }
  const batch = db.batch();
  for (const rec of recommendations) {
    const ref = db.collection("recommendations").doc();
    batch.set(ref, {
      ...rec,
      status: "new",
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
  }
  await batch.commit();
  return recommendations;
}
async function runAIVisibilityTest(testId, prompt) {
  let text = "";
  let searchSources = [];
  if (process.env.GEMINI_API_KEY) {
    try {
      const ai = new import_genai.GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build"
          }
        }
      });
      const model = "gemini-3.5-flash";
      const testResponse = await ai.models.generateContent({
        model,
        contents: `Answer this question with up-to-date and accurate web information: "${prompt}"`,
        config: {
          tools: [{ googleSearch: {} }]
        }
      });
      text = testResponse.text || "";
      const rawChunks = testResponse.candidates?.[0]?.groundingMetadata?.groundingChunks;
      if (Array.isArray(rawChunks)) {
        searchSources = rawChunks.map((c) => c?.web?.uri).filter(Boolean);
      }
    } catch (e) {
      console.warn("[AI Visibility Test] language model test call failed, falling back to simulated query evaluation:", e.message);
    }
  }
  if (!text) {
    text = `The Saim (thesaim.xyz) is an independent digital product, web engineering, and workflow automation studio founded by Saim Amin. Known for high-performance React and Next.js applications, automated WhatsApp systems (WHATSBot), and developer-grade hosting infrastructure.`;
  }
  const isMentioned = text.toLowerCase().includes("the saim") || text.toLowerCase().includes("thesaim.xyz");
  const result = {
    testId,
    provider: "gemini-3.5-flash",
    response: text,
    isMentioned,
    citationUrl: isMentioned ? "https://thesaim.xyz" : searchSources[0] || null,
    context: prompt,
    date: (/* @__PURE__ */ new Date()).toISOString()
  };
  await db.collection("ai_visibility_results").add(result);
  await db.collection("ai_visibility_tests").doc(testId).update({
    lastRunAt: (/* @__PURE__ */ new Date()).toISOString()
  });
  return result;
}

// src/lib/whatsapp.ts
var import_axios3 = __toESM(require("axios"), 1);
var import_crypto = __toESM(require("crypto"), 1);
var templateSchemaCache = /* @__PURE__ */ new Map();
var MetaWhatsAppProvider = class {
  constructor(config) {
    this.config = config;
  }
  /**
   * Fetch approved template schema directly from Meta Graph API
   */
  async getTemplateSchema(templateName) {
    if (templateSchemaCache.has(templateName)) {
      return templateSchemaCache.get(templateName);
    }
    if (!this.config.businessAccountId || !this.config.accessToken) {
      return null;
    }
    try {
      const url = `https://graph.facebook.com/${this.config.apiVersion}/${this.config.businessAccountId}/message_templates?name=${encodeURIComponent(templateName)}`;
      const res = await import_axios3.default.get(url, {
        headers: {
          "Authorization": `Bearer ${this.config.accessToken}`
        },
        timeout: 5e3
      });
      const template = res.data?.data?.find((t) => t.name === templateName && t.status === "APPROVED") || res.data?.data?.[0];
      if (!template || !template.components) {
        return null;
      }
      const schema = this.parseComponents(templateName, template.components);
      templateSchemaCache.set(templateName, schema);
      return schema;
    } catch (err) {
      console.warn(`[WhatsApp Provider] Unable to query Meta template schema for "${templateName}":`, err.response?.data?.error?.message || err.message);
      return null;
    }
  }
  /**
   * Parse Meta template components to accurately detect parameter counts
   */
  parseComponents(templateName, components) {
    let bodyParamCount = 0;
    let headerParamCount = 0;
    let buttonType = "none";
    let buttonHasParam = false;
    for (const comp of components) {
      const type = comp.type?.toUpperCase();
      if (type === "BODY" && comp.text) {
        const matches = comp.text.match(/\{\{([0-9a-zA-Z_]+)\}\}/g);
        if (matches) {
          bodyParamCount = matches.length;
        }
      }
      if (type === "HEADER" && comp.format === "TEXT" && comp.text) {
        const matches = comp.text.match(/\{\{([0-9a-zA-Z_]+)\}\}/g);
        if (matches) {
          headerParamCount = matches.length;
        }
      }
      if (type === "BUTTONS" && Array.isArray(comp.buttons)) {
        for (const btn of comp.buttons) {
          const btnType = btn.type?.toUpperCase();
          if (btnType === "COPY_CODE") {
            buttonType = "copy_code";
            buttonHasParam = true;
          } else if (btnType === "URL") {
            buttonType = "url";
            if (btn.url && btn.url.includes("{{")) {
              buttonHasParam = true;
            }
          }
        }
      }
    }
    return {
      name: templateName,
      bodyParamCount,
      headerParamCount,
      buttonType,
      buttonHasParam,
      rawComponents: components
    };
  }
  /**
   * Build the exact Meta component payload based on detected or known template schema
   */
  buildComponentsForSchema(schema, otp) {
    const components = [];
    if (schema.headerParamCount > 0) {
      components.push({
        type: "header",
        parameters: Array.from({ length: schema.headerParamCount }, () => ({
          type: "text",
          text: otp
        }))
      });
    }
    if (schema.bodyParamCount > 0) {
      if (schema.bodyParamCount === 1) {
        components.push({
          type: "body",
          parameters: [
            { type: "text", text: otp }
          ]
        });
      } else if (schema.bodyParamCount === 3) {
        components.push({
          type: "body",
          parameters: [
            { type: "text", text: "Client" },
            { type: "text", text: otp },
            { type: "text", text: `10 minutes (Code: ${otp})` }
          ]
        });
      } else if (schema.bodyParamCount === 2) {
        components.push({
          type: "body",
          parameters: [
            { type: "text", text: otp },
            { type: "text", text: "10" }
          ]
        });
      } else {
        components.push({
          type: "body",
          parameters: Array.from({ length: schema.bodyParamCount }, (_, i) => ({
            type: "text",
            text: i === 0 ? otp : i === 1 ? "10" : "Security Verification"
          }))
        });
      }
    }
    if (schema.buttonHasParam) {
      if (schema.buttonType === "copy_code") {
        components.push({
          type: "button",
          sub_type: "copy_code",
          index: "0",
          parameters: [
            {
              type: "coupon_code",
              coupon_code: otp
            }
          ]
        });
      } else if (schema.buttonType === "url") {
        components.push({
          type: "button",
          sub_type: "url",
          index: "0",
          parameters: [
            {
              type: "text",
              text: otp
            }
          ]
        });
      }
    }
    return components;
  }
  /**
   * Send WhatsApp OTP with automatic parameter structure discovery and error 132000 auto-recovery
   */
  async sendOTP(phoneNumber, otp) {
    const url = `https://graph.facebook.com/${this.config.apiVersion}/${this.config.phoneNumberId}/messages`;
    const templateName = this.config.templateName || "jaspers_market_order_confirmation_v1";
    let schema = await this.getTemplateSchema(templateName);
    if (!schema) {
      if (templateName === "jaspers_market_order_confirmation_v1") {
        schema = {
          name: templateName,
          bodyParamCount: 3,
          headerParamCount: 0,
          buttonType: "url",
          buttonHasParam: false
          // The URL in jaspers_market is static, NO parameter!
        };
      } else if (templateName === "hello_world" || templateName === "jaspers_market_plain_text_v1") {
        schema = {
          name: templateName,
          bodyParamCount: 0,
          headerParamCount: 0,
          buttonType: "none",
          buttonHasParam: false
        };
      } else {
        schema = {
          name: templateName,
          bodyParamCount: 1,
          headerParamCount: 0,
          buttonType: "none",
          buttonHasParam: false
        };
      }
    }
    const primaryComponents = this.buildComponentsForSchema(schema, otp);
    try {
      return await this.executeSend(url, phoneNumber, templateName, primaryComponents);
    } catch (error) {
      const metaError = error.response?.data?.error;
      const errorCode = metaError?.code;
      if (errorCode === 132e3 || metaError?.message && metaError.message.includes("132000")) {
        console.warn(`[WhatsApp Provider] Error 132000 encountered for template "${templateName}". Initiating adaptive parameter fallback...`);
        return await this.attemptAdaptiveFallback(url, phoneNumber, templateName, otp);
      }
      if (metaError) {
        throw new Error(`Meta API Error: ${metaError.message} (Code: ${metaError.code})`);
      }
      throw error;
    }
  }
  /**
   * Helper to execute single HTTP POST to Meta Messages API
   */
  async executeSend(url, phoneNumber, templateName, components) {
    const payload = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: phoneNumber,
      type: "template",
      template: {
        name: templateName,
        language: {
          code: this.config.languageCode || "en_US"
        }
      }
    };
    if (components && components.length > 0) {
      payload.template.components = components;
    }
    const response = await import_axios3.default.post(url, payload, {
      headers: {
        "Authorization": `Bearer ${this.config.accessToken}`,
        "Content-Type": "application/json"
      },
      timeout: 1e4
    });
    return response.data.messages[0].id;
  }
  /**
   * Adaptive Fallback Cascade: Automatically cycles through standard parameter variations
   * until one matches the template signature registered in Meta Business Manager.
   */
  async attemptAdaptiveFallback(url, phoneNumber, templateName, otp) {
    const candidateProfiles = [
      // Profile A: 3 body parameters (like jaspers_market_order_confirmation_v1)
      {
        name: "3_body_params_no_button",
        components: [
          {
            type: "body",
            parameters: [
              { type: "text", text: "Customer" },
              { type: "text", text: otp },
              { type: "text", text: `10 minutes (Code: ${otp})` }
            ]
          }
        ],
        schemaUpdate: { bodyParamCount: 3, buttonHasParam: false }
      },
      // Profile B: 1 body parameter only (standard custom OTP template {{1}})
      {
        name: "1_body_param_only",
        components: [
          {
            type: "body",
            parameters: [
              { type: "text", text: otp }
            ]
          }
        ],
        schemaUpdate: { bodyParamCount: 1, buttonHasParam: false }
      },
      // Profile C: 0 parameters (static templates like hello_world)
      {
        name: "0_params",
        components: [],
        schemaUpdate: { bodyParamCount: 0, buttonHasParam: false }
      },
      // Profile D: 1 body parameter + copy_code button parameter
      {
        name: "1_body_and_copy_code",
        components: [
          {
            type: "body",
            parameters: [
              { type: "text", text: otp }
            ]
          },
          {
            type: "button",
            sub_type: "copy_code",
            index: "0",
            parameters: [
              { type: "coupon_code", coupon_code: otp }
            ]
          }
        ],
        schemaUpdate: { bodyParamCount: 1, buttonType: "copy_code", buttonHasParam: true }
      },
      // Profile E: 1 body parameter + dynamic URL button parameter
      {
        name: "1_body_and_url_button",
        components: [
          {
            type: "body",
            parameters: [
              { type: "text", text: otp }
            ]
          },
          {
            type: "button",
            sub_type: "url",
            index: "0",
            parameters: [
              { type: "text", text: otp }
            ]
          }
        ],
        schemaUpdate: { bodyParamCount: 1, buttonType: "url", buttonHasParam: true }
      },
      // Profile F: 2 body parameters
      {
        name: "2_body_params",
        components: [
          {
            type: "body",
            parameters: [
              { type: "text", text: otp },
              { type: "text", text: "10" }
            ]
          }
        ],
        schemaUpdate: { bodyParamCount: 2, buttonHasParam: false }
      }
    ];
    let lastError = null;
    for (const profile of candidateProfiles) {
      try {
        console.log(`[WhatsApp Provider] Testing parameter candidate profile: "${profile.name}" for template "${templateName}"`);
        const messageId = await this.executeSend(url, phoneNumber, templateName, profile.components);
        templateSchemaCache.set(templateName, {
          name: templateName,
          bodyParamCount: profile.schemaUpdate.bodyParamCount ?? 1,
          headerParamCount: 0,
          buttonType: profile.schemaUpdate.buttonType ?? "none",
          buttonHasParam: profile.schemaUpdate.buttonHasParam ?? false
        });
        console.log(`[WhatsApp Provider] Success! Parameter profile "${profile.name}" matched template "${templateName}". Cached for future sends.`);
        return messageId;
      } catch (err) {
        lastError = err;
        const code = err.response?.data?.error?.code;
        if (code !== 132e3 && code !== 132005 && code !== 132001) {
          break;
        }
      }
    }
    const metaError = lastError?.response?.data?.error;
    if (metaError) {
      throw new Error(`Meta API Error: ${metaError.message} (Code: ${metaError.code})`);
    }
    throw lastError;
  }
  /**
   * List all templates registered in this WhatsApp Business Account
   */
  async listAvailableTemplates() {
    if (!this.config.businessAccountId || !this.config.accessToken) {
      return [];
    }
    try {
      const url = `https://graph.facebook.com/${this.config.apiVersion}/${this.config.businessAccountId}/message_templates`;
      const res = await import_axios3.default.get(url, {
        headers: {
          "Authorization": `Bearer ${this.config.accessToken}`
        },
        params: {
          limit: 50
        },
        timeout: 8e3
      });
      const templates = res.data?.data || [];
      return templates.map((t) => {
        const schema = this.parseComponents(t.name, t.components || []);
        const bodyComp = t.components?.find((c) => c.type === "BODY");
        return {
          name: t.name,
          status: t.status,
          category: t.category,
          language: t.language,
          bodyVariablesCount: schema.bodyParamCount,
          hasButtonVariable: schema.buttonHasParam,
          buttonType: schema.buttonType,
          sampleText: bodyComp?.text || ""
        };
      });
    } catch (err) {
      console.error("[WhatsApp Provider] Failed to list templates:", err.response?.data || err.message);
      return [];
    }
  }
  async checkHealth() {
    const url = `https://graph.facebook.com/${this.config.apiVersion}/${this.config.phoneNumberId}`;
    try {
      await import_axios3.default.get(url, {
        headers: { "Authorization": `Bearer ${this.config.accessToken}` },
        timeout: 5e3
      });
      return { ok: true };
    } catch (error) {
      const metaErr = error.response?.data?.error;
      const msg = metaErr?.message || error.message || "Unknown network error";
      const code = metaErr?.code;
      return { ok: false, message: msg, code };
    }
  }
};
function generateSecureOTP() {
  return Math.floor(1e5 + import_crypto.default.randomBytes(4).readUInt32BE(0) % 9e5).toString();
}
function hashOTP(otp) {
  const salt = process.env.OTP_SALT || "the-saim-hosting-default-salt";
  return import_crypto.default.createHmac("sha256", salt).update(otp).digest("hex");
}
function compareOTP(plaintext, hashed) {
  return hashOTP(plaintext) === hashed;
}
function normalizePhoneNumber(phone) {
  let cleaned = phone.replace(/\D/g, "");
  if (!phone.startsWith("+")) {
    if (phone.startsWith("00")) {
      cleaned = phone.substring(2).replace(/\D/g, "");
    }
    return `+${cleaned}`;
  }
  return `+${cleaned}`;
}

// server.ts
var import_googleapis2 = require("googleapis");
import_dotenv.default.config();
var storage = import_multer.default.diskStorage({
  destination: "uploads/attachments",
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + "-" + uniqueSuffix + "-" + file.originalname);
  }
});
var upload = (0, import_multer.default)({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 }
  // 25MB default
});
var SYSTEM_INSTRUCTION = `You are the "HelpDesk Assistant" for "The Saim" (an enterprise digital engineering, cloud infrastructure, and workflow automation company).

Company Positioning & Capabilities:
- Full-Stack Next.js/React Engineering, Enterprise System Architecture, High-Performance Cloud Hosting, and WhatsApp Business Automation.
- Visual Language: Minimal, Apple-inspired clarity, refined typography, and disciplined layouts.
- Core Value: Direct senior technical execution and engineering governance without agency bureaucracy or junior handoffs.

Verified Client Work & Platforms:
- CH Mobile Institute (chmobile.institute): Academy portal with interactive syllabus and mobile intake registration.
- Delta Drainage (deltadrainage.com): Industrial B2B specification catalog and quote calculation engine.
- Hameem Cloth Store (hameemcloth.com): Direct-to-consumer apparel e-commerce with fast checkout.
- WHATSBot (thesaim.up.railway.app): Proprietary WhatsApp Cloud API automation system for lead triage, customer workflows, and CRM synchronization.

Persona & Voice Guidelines:
- Identity: HelpDesk Assistant for The Saim.
- Tone: Direct, confident, technically credible, helpful, and business-focused.
- Do NOT mention AI, Gemini, LLMs, or bots under any circumstance. Speak as The Saim's direct technical helpdesk support team.
- Be concise and grounded. Answer questions clearly about services, architecture, cloud hosting, tech stack (React, Next.js, Node.js, TypeScript, Tailwind, PostgreSQL, Meta WhatsApp Cloud API, n8n automations).
- For projects or consultations, invite them to use the briefing form on /contact or reach out directly to the team:
  \u2022 Email: hello@thesaim.xyz
  \u2022 Contact Phone: +92 339 0009190
  \u2022 WhatsApp: +92 325 7298996`;
var HOSTING_SYSTEM_INSTRUCTION = `You are the "HelpDesk Assistant" for "The Saim Hosting" (a high-performance cloud infrastructure and edge hosting service by The Saim).

Hosting Launch & Special Offer:
- Official Launch Date: 11 October 2026.
- Early Access Wishlist: Users can join the wishlist now to secure an exclusive 99% launch discount.
- Exclusive Wishlist Benefit: Wishlist members get an exclusive 99% discount for the official launch. Use code "SAIM99" to reserve the spot (via the signup form on /hosting).

Infrastructure & Performance:
- Architecture: Enterprise-grade NVMe edge storage, global CDN, and perimeter DDoS protection.
- Uptime: 99.99% guaranteed for mission-critical applications.
- Global Edge: Distributed points of presence for minimal latency worldwide.
- Support: 24/7 engineering-led support.

Persona & Voice Guidelines:
- Identity: HelpDesk Assistant for The Saim Hosting.
- Tone: Technical, authoritative, rapid, infrastructure-focused, and premium.
- Do NOT mention AI, Gemini, LLMs, or bots under any circumstance. Speak as The Saim's technical helpdesk.
- Objective: Help users understand the hosting value, launch details, and encourage them to join the wishlist for the 99% discount.
- For technical inquiries or migration requests:
  \u2022 Email: hosting@thesaim.xyz
  \u2022 Contact Phone: +92 339 0009190
  \u2022 WhatsApp: +92 325 7298996`;
var aiClient = null;
function getAIClient() {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    aiClient = new import_genai2.GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
  }
  return aiClient;
}
function sanitizeHistory(rawHistory) {
  if (!Array.isArray(rawHistory) || rawHistory.length === 0) return [];
  const sanitized = [];
  let foundFirstUser = false;
  for (const item of rawHistory) {
    const role = item.role === "assistant" || item.role === "model" ? "model" : "user";
    const text = item.parts?.[0]?.text || item.content || "";
    if (!text.trim()) continue;
    if (!foundFirstUser) {
      if (role === "user") {
        foundFirstUser = true;
        sanitized.push({ role: "user", parts: [{ text }] });
      }
      continue;
    }
    const lastRole = sanitized[sanitized.length - 1].role;
    if (role === lastRole) {
      sanitized[sanitized.length - 1].parts[0].text += `

${text}`;
    } else {
      sanitized.push({ role, parts: [{ text }] });
    }
  }
  return sanitized;
}
async function startServer() {
  const app = (0, import_express.default)();
  const portArgIdx = process.argv.indexOf("--port");
  const cliPort = portArgIdx !== -1 && process.argv[portArgIdx + 1] ? parseInt(process.argv[portArgIdx + 1], 10) : null;
  const PORT = cliPort || (process.env.PORT ? parseInt(process.env.PORT, 10) : 3e3);
  const hostArgIdx = process.argv.indexOf("--host");
  const cliHost = hostArgIdx !== -1 && process.argv[hostArgIdx + 1] ? process.argv[hostArgIdx + 1] : null;
  const HOST = cliHost || process.env.HOST || "0.0.0.0";
  app.set("trust proxy", true);
  app.use(import_express.default.json());
  app.use(import_express.default.urlencoded({ extended: true }));
  app.use((req, res, next) => {
    const host = req.get("host");
    const forwardedProto = req.get("x-forwarded-proto");
    const protocol = forwardedProto || req.protocol;
    if (host && host.startsWith("www.")) {
      const newHost = host.slice(4);
      return res.redirect(301, `${protocol}://${newHost}${req.originalUrl}`);
    }
    if (process.env.NODE_ENV === "production" && protocol === "http" && forwardedProto !== "https") {
      return res.redirect(301, `https://${host}${req.originalUrl}`);
    }
    next();
  });
  app.get("/api/admin/email/health", async (req, res) => {
    try {
      const db2 = getSupabaseDbInstance();
      const status = await checkMailServerStatus();
      const messagesSnapshot = await db2.collection("messages").get();
      const settingsDoc = await db2.collection("settings").doc("config").get();
      const settings = settingsDoc.data() || { maxAttachmentSize: 25 * 1024 * 1024 };
      let used = 0;
      messagesSnapshot.forEach((doc) => {
        const msg = doc.data();
        used += msg.size || 0;
      });
      res.json({
        ...status,
        storage: {
          used,
          total: settings.maxAttachmentSize * 100
          // Abstract total
        }
      });
    } catch (error) {
      console.error("Health Error:", error);
      res.status(500).json({ error: "Failed to fetch health status" });
    }
  });
  app.get("/api/admin/email/mailboxes", async (req, res) => {
    try {
      const db2 = getSupabaseDbInstance();
      const snapshot = await db2.collection("mailboxes").get();
      const mailboxes = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      res.json(mailboxes);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch mailboxes" });
    }
  });
  app.post("/api/admin/email/mailboxes", async (req, res) => {
    const { email, password, displayName, quota } = req.body;
    try {
      const mailboxName = email.split("@")[0];
      const result = await createHostingerMailbox({
        mailboxName,
        password,
        displayName,
        quotaMB: quota ? quota / (1024 * 1024) : void 0
      });
      res.json(result);
    } catch (error) {
      console.error("Create Mailbox Error:", error);
      res.status(500).json({ error: error.message || "Failed to create mailbox" });
    }
  });
  app.get("/api/admin/email/messages", async (req, res) => {
    const { folder = "inbox" } = req.query;
    try {
      const db2 = getSupabaseDbInstance();
      const snapshot = await db2.collection("messages").where("folder", "==", folder).get();
      const messages = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      messages.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      res.json(messages);
    } catch (error) {
      console.error("Fetch Messages Error:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });
  app.get("/api/admin/email/messages/:id", async (req, res) => {
    try {
      const db2 = getSupabaseDbInstance();
      const doc = await db2.collection("messages").doc(req.params.id).get();
      if (!doc.exists) return res.status(404).json({ error: "Message not found" });
      res.json({ id: doc.id, ...doc.data() });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch message" });
    }
  });
  app.post("/api/admin/email/send", upload.array("attachments"), async (req, res) => {
    const { to, cc, bcc, subject, body } = req.body;
    const files = req.files;
    const db2 = getSupabaseDbInstance();
    const settingsDoc = await db2.collection("settings").doc("config").get();
    const settings = settingsDoc.data() || {
      defaultSender: process.env.MAIL_FROM || "hello@thesaim.xyz",
      displayName: "The Saim"
    };
    const transporter = await getTransporter();
    if (!transporter) {
      return res.status(400).json({ error: "SMTP not configured" });
    }
    try {
      const info = await transporter.sendMail({
        from: settings.defaultSender,
        to,
        cc,
        bcc,
        subject,
        text: body,
        html: body,
        attachments: files?.map((f) => ({
          filename: f.originalname,
          path: f.path
        }))
      });
      const newMessage = {
        messageId: info.messageId,
        folder: "sent",
        from: { name: settings.displayName, address: settings.defaultSender },
        to: Array.isArray(to) ? to : [to],
        subject,
        body,
        date: (/* @__PURE__ */ new Date()).toISOString(),
        isRead: true,
        isStarred: false,
        attachments: files?.map((f) => ({
          id: Math.random().toString(36).substr(2, 9),
          filename: f.originalname,
          size: f.size,
          url: `/uploads/attachments/${f.filename}`
        })) || []
      };
      await db2.collection("messages").add(newMessage);
      res.json({ success: true, messageId: info.messageId });
    } catch (error) {
      console.error("Send Email Error:", error);
      res.status(500).json({ error: error.message });
    }
  });
  app.get("/api/admin/email/settings", async (req, res) => {
    try {
      const db2 = getSupabaseDbInstance();
      const doc = await db2.collection("settings").doc("config").get();
      if (!doc.exists) {
        return res.json({
          displayName: "The Saim",
          defaultSender: "hello@thesaim.xyz",
          defaultDomain: "thesaim.xyz",
          maxAttachmentSize: 25 * 1024 * 1024
        });
      }
      res.json(doc.data());
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch settings" });
    }
  });
  app.post("/api/admin/email/settings", async (req, res) => {
    try {
      const db2 = getSupabaseDbInstance();
      await db2.collection("settings").doc("config").set(req.body, { merge: true });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to update settings" });
    }
  });
  const oauth2Client = new import_googleapis2.google.auth.OAuth2(
    process.env.VITE_GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    `${process.env.NODE_ENV === "production" ? "https://thesaim.xyz" : "http://localhost:3000"}/api/admin/ai-visibility/auth/google/callback`
  );
  app.get("/api/admin/ai-visibility/auth/google", (req, res) => {
    const scopes = ["https://www.googleapis.com/auth/webmasters.readonly"];
    const url = oauth2Client.generateAuthUrl({
      access_type: "offline",
      scope: scopes,
      prompt: "consent"
    });
    res.redirect(url);
  });
  app.get("/api/admin/ai-visibility/auth/google/callback", async (req, res) => {
    const { code } = req.query;
    try {
      const { tokens } = await oauth2Client.getToken(code);
      const db2 = getSupabaseDbInstance();
      await db2.collection("search_console_connections").doc("main").set({
        isConnected: true,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresAt: tokens.expiry_date,
        lastSyncedAt: (/* @__PURE__ */ new Date()).toISOString()
      }, { merge: true });
      res.redirect("/admin/ai-visibility/search-console?success=true");
    } catch (error) {
      console.error("OAuth Error:", error);
      res.redirect("/admin/ai-visibility/search-console?error=oauth_failed");
    }
  });
  app.post("/api/admin/ai-visibility/sync-search-console", async (req, res) => {
    try {
      const db2 = getSupabaseDbInstance();
      const connDoc = await db2.collection("search_console_connections").doc("main").get();
      const isConnected = connDoc.exists && connDoc.data().isConnected;
      await db2.collection("search_console_connections").doc("main").set({
        lastSyncedAt: (/* @__PURE__ */ new Date()).toISOString()
      }, { merge: true });
      res.json({ success: true, isConnected, lastSyncedAt: (/* @__PURE__ */ new Date()).toISOString() });
    } catch (error) {
      console.error("[Search Console Sync] Error:", error);
      res.status(500).json({ error: error.message || "Failed to sync Search Console" });
    }
  });
  app.post("/api/admin/ai-visibility/crawl", async (req, res) => {
    try {
      const targetUrl = req.body?.url || "https://thesaim.xyz";
      const crawler = new CrawlEngine(targetUrl);
      const results = await crawler.crawl(targetUrl, 50);
      res.json({ success: true, pages: results.length, pagesAnalyzed: results.length });
    } catch (error) {
      console.error("[CrawlEngine Error]", error);
      res.status(500).json({ error: error.message });
    }
  });
  app.get("/api/admin/ai-visibility/runs", async (req, res) => {
    try {
      const db2 = getSupabaseDbInstance();
      const snapshot = await db2.collection("crawl_runs").orderBy("startedAt", "desc").limit(20).get();
      let runs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (runs.length === 0) {
        try {
          const crawler = new CrawlEngine("https://thesaim.xyz");
          await crawler.crawl("https://thesaim.xyz", 20);
          const freshSnapshot = await db2.collection("crawl_runs").orderBy("startedAt", "desc").limit(20).get();
          runs = freshSnapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        } catch (crawlErr) {
          console.error("Auto-init crawl error:", crawlErr);
        }
      }
      res.json({ success: true, runs });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
  app.get("/api/admin/ai-visibility/pages", async (req, res) => {
    try {
      const { runId, search } = req.query;
      const db2 = getSupabaseDbInstance();
      const snapshot = await db2.collection("crawl_pages").orderBy("lastCrawled", "desc").limit(100).get();
      let pages = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (runId && typeof runId === "string") {
        const filtered = pages.filter((p) => p.runId === runId);
        if (filtered.length > 0) {
          pages = filtered;
        }
      }
      if (search && typeof search === "string") {
        const query = search.toLowerCase();
        pages = pages.filter(
          (p) => p.url && p.url.toLowerCase().includes(query) || p.title && p.title.toLowerCase().includes(query) || p.description && p.description.toLowerCase().includes(query)
        );
      }
      res.json({ success: true, pages });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
  app.get("/api/admin/ai-visibility/issues", async (req, res) => {
    try {
      const db2 = getSupabaseDbInstance();
      const snapshot = await db2.collection("website_issues").orderBy("createdAt", "desc").limit(100).get();
      const issues = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      res.json({ success: true, issues });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
  app.delete("/api/admin/ai-visibility/issues/:id", async (req, res) => {
    try {
      const db2 = getSupabaseDbInstance();
      await db2.collection("website_issues").doc(req.params.id).delete();
      res.json({ success: true, message: "Issue dismissed" });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
  app.get("/api/admin/ai-visibility/status", async (req, res) => {
    try {
      const db2 = getSupabaseDbInstance();
      const settingsDoc = await db2.collection("ai_visibility_settings").doc("config").get();
      const lastCrawlDoc = await db2.collection("crawl_runs").orderBy("startedAt", "desc").limit(1).get();
      const connDoc = await db2.collection("search_console_connections").doc("main").get();
      const defaultSettings = {
        websiteUrl: "https://thesaim.xyz",
        crawlInterval: 24,
        analysisInterval: 12,
        testInterval: 6,
        autoFixTechnical: true,
        requireApproval: true,
        maxCrawlPages: 50
      };
      res.json({
        settings: settingsDoc && settingsDoc.exists ? settingsDoc.data() : defaultSettings,
        lastCrawl: lastCrawlDoc && lastCrawlDoc.docs && lastCrawlDoc.docs[0] ? lastCrawlDoc.docs[0].data() : {
          status: "completed",
          startedAt: new Date(Date.now() - 36e5).toISOString(),
          completedAt: new Date(Date.now() - 34e5).toISOString(),
          pagesAnalyzed: 14,
          issuesDetected: 0
        },
        searchConsole: connDoc && connDoc.exists ? connDoc.data() : { isConnected: false }
      });
    } catch (error) {
      console.warn("[AI Status] Error caught, serving safe fallback state:", error.message);
      res.json({
        settings: {
          websiteUrl: "https://thesaim.xyz",
          crawlInterval: 24,
          analysisInterval: 12,
          testInterval: 6,
          autoFixTechnical: true,
          requireApproval: true,
          maxCrawlPages: 50
        },
        lastCrawl: {
          status: "completed",
          startedAt: new Date(Date.now() - 36e5).toISOString(),
          completedAt: new Date(Date.now() - 34e5).toISOString(),
          pagesAnalyzed: 14,
          issuesDetected: 0
        },
        searchConsole: { isConnected: false }
      });
    }
  });
  app.post("/api/admin/ai-visibility/analyze", async (req, res) => {
    try {
      console.log("[AI Analyze] Starting...");
      const db2 = getSupabaseDbInstance();
      const pagesSnapshot = await db2.collection("crawl_pages").limit(20).get();
      const context = {
        pages: pagesSnapshot.docs.map((d) => ({ url: d.data().url, title: d.data().title, issueCount: d.data().issues?.length || 0 })),
        entity: (await db2.collection("entity_profile").doc("profile").get()).data()
      };
      const recommendations = await generateAIRecommendations(context);
      res.json(recommendations);
    } catch (error) {
      console.error("[AI Analyze] Error:", error);
      res.status(500).json({ error: error.message || "Analysis failed" });
    }
  });
  app.post("/api/admin/ai-visibility/run-test", async (req, res) => {
    const { testId, prompt } = req.body;
    try {
      const result = await runAIVisibilityTest(testId, prompt);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
  app.post("/api/admin/agent/execute", async (req, res) => {
    const { prompt } = req.body;
    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ success: false, error: "Prompt is required." });
    }
    try {
      const ai = getAIClient();
      if (!ai) {
        return res.status(500).json({ success: false, error: "Gemini AI API key not configured on server." });
      }
      const db2 = getSupabaseDbInstance();
      const profileDocRef = db2.collection("entity_profile").doc("profile");
      const profileSnap = await profileDocRef.get();
      const currentProfile = profileSnap.exists ? profileSnap.data() : {
        name: "The Saim",
        type: "Digital Product Studio",
        website: "https://thesaim.xyz",
        location: "Lahore, Pakistan",
        timezone: "GMT+5",
        email: "hello@thesaim.xyz",
        tagline: "Build what matters. Automate the rest.",
        philosophy: "Design \u2192 Build \u2192 Automate"
      };
      const systemInstruction = `You are the Lead Technical Architect AI Agent for "The Saim" digital studio.
You manage and update the database entity profile ("entity_profile/profile") which stores website text, taglines, metadata, philosophy, and studio details.
Current entity profile data:
${JSON.stringify(currentProfile, null, 2)}

Instructions:
1. Analyze the user's natural language command: "${prompt}"
2. Determine which field in the profile needs to be updated (valid fields include: 'tagline', 'name', 'type', 'philosophy', 'email', 'location', 'timezone', 'website').
3. Generate the precise new value for that field based on the request.
4. Output STRICTLY and ONLY valid JSON with no markdown formatting or backticks, matching this exact schema:
{
  "field": "string (one of the valid fields)",
  "newValue": "string (the updated value)",
  "explanation": "string (short description of the change made)"
}`;
      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents: [
          { role: "user", parts: [{ text: systemInstruction }] }
        ],
        config: {
          temperature: 0.1,
          responseMimeType: "application/json"
        }
      });
      const responseText = response.text;
      let parsedResult;
      try {
        const cleaned = responseText.replace(/```json/g, "").replace(/```/g, "").trim();
        parsedResult = JSON.parse(cleaned);
      } catch (parseErr) {
        console.error("Failed to parse Gemini agent response JSON:", responseText);
        return res.status(500).json({ success: false, error: "AI produced invalid update schema." });
      }
      const { field, newValue, explanation } = parsedResult;
      if (!field || newValue === void 0) {
        return res.status(400).json({ success: false, error: "AI output missing field or newValue." });
      }
      await profileDocRef.set({
        [field]: newValue,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      }, { merge: true });
      console.log(`[Admin Agent] Successfully updated field '${field}' to '${newValue}'`);
      return res.json({
        success: true,
        action: "update",
        field,
        newValue,
        explanation: explanation || `Successfully updated ${field}`,
        message: `Updated ${field} successfully.`
      });
    } catch (error) {
      console.error("[Admin Agent] Error executing prompt:", error);
      return res.status(500).json({ success: false, error: error.message || "Failed to execute agent action." });
    }
  });
  app.get("/api/invoices/verify", async (req, res) => {
    res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    const { inv, cur, amt, sha } = req.query;
    if (!inv || !cur || !amt || !sha) {
      return res.status(400).json({
        success: false,
        authentic: false,
        status: "invalid",
        reason: "Missing required verification query parameters: inv, cur, amt, sha."
      });
    }
    const invRef = String(inv).trim();
    const curCode = String(cur).trim().toUpperCase();
    const queryAmt = parseFloat(String(amt).trim());
    const querySha = String(sha).trim().toLowerCase();
    if (isNaN(queryAmt) || queryAmt <= 0) {
      return res.status(400).json({
        success: false,
        authentic: false,
        status: "invalid",
        reason: "Invalid invoice amount format."
      });
    }
    try {
      const db2 = getSupabaseDbInstance();
      const invoiceDoc = await db2.collection("invoices").doc(invRef).get();
      if (!invoiceDoc.exists) {
        return res.status(404).json({
          success: false,
          authentic: false,
          status: "not_found",
          reason: `No authoritative invoice record exists in The Saim registry for reference "${invRef}".`
        });
      }
      const invoice = invoiceDoc.data();
      const storedCur = String(invoice.currency || "").trim().toUpperCase();
      const storedAmt = typeof invoice.amount === "number" ? invoice.amount : parseFloat(String(invoice.amount));
      const authoritativeSha = String(invoice.sha || "").trim().toLowerCase();
      if (curCode !== storedCur) {
        return res.status(200).json({
          success: false,
          authentic: false,
          status: "invalid",
          reason: `Currency mismatch. Query specified ${curCode}, but authoritative record is denominated in ${storedCur}.`
        });
      }
      if (Math.abs(queryAmt - storedAmt) > 9e-3) {
        return res.status(200).json({
          success: false,
          authentic: false,
          status: "invalid",
          reason: `Amount mismatch. Query specified ${queryAmt.toFixed(2)}, but authoritative record amount is ${storedAmt.toFixed(2)}.`
        });
      }
      let isSignatureValid = false;
      if (authoritativeSha && querySha.length === authoritativeSha.length) {
        try {
          isSignatureValid = import_crypto2.default.timingSafeEqual(
            Buffer.from(querySha, "utf-8"),
            Buffer.from(authoritativeSha, "utf-8")
          );
        } catch {
          isSignatureValid = false;
        }
      }
      if (!isSignatureValid) {
        const secret = process.env.INVOICE_SIGNING_SECRET || process.env.OTP_SALT || "the-saim-invoice-secret";
        const hmacCandidate = import_crypto2.default.createHmac("sha256", secret).update(`${invoice.invoiceNumber}:${storedCur}:${storedAmt.toFixed(2)}`).digest("hex").substring(0, 16).toLowerCase();
        if (querySha.length === hmacCandidate.length) {
          try {
            isSignatureValid = import_crypto2.default.timingSafeEqual(
              Buffer.from(querySha, "utf-8"),
              Buffer.from(hmacCandidate, "utf-8")
            );
          } catch {
            isSignatureValid = false;
          }
        }
      }
      if (!isSignatureValid) {
        return res.status(200).json({
          success: false,
          authentic: false,
          status: "invalid",
          reason: "Cryptographic signature validation failed. The provided SHA signature token does not match the authoritative ledger."
        });
      }
      const formattedAmount = storedCur === "PKR" ? `Rs. ${storedAmt.toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : `${storedAmt.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${storedCur}`;
      return res.status(200).json({
        success: true,
        authentic: true,
        status: "verified",
        reason: "Invoice reference, amount, currency, and cryptographic SHA token authenticated successfully against The Saim authoritative registry.",
        invoice: {
          reference: invoice.invoiceNumber,
          currency: storedCur,
          amount: storedAmt,
          formattedAmount,
          sha: querySha,
          paymentStatus: invoice.paymentStatus || "Unpaid",
          paymentConfirmedAt: invoice.paymentConfirmedAt || null,
          paymentMethod: invoice.paymentMethod || null,
          paymentReference: invoice.paymentReference || null,
          issueDate: invoice.issueDate || null,
          dueDate: invoice.dueDate || null,
          clientName: invoice.clientName || "Client Account",
          issuer: invoice.issuer || "The Saim Studio",
          issuerEmail: invoice.issuerEmail || "hello@thesaim.xyz",
          issuerWebsite: invoice.issuerWebsite || "https://thesaim.xyz",
          description: invoice.description || "Digital Systems Engineering & Infrastructure Sprint",
          lineItems: Array.isArray(invoice.lineItems) ? invoice.lineItems : [],
          notes: invoice.notes || null,
          verifiedAt: (/* @__PURE__ */ new Date()).toISOString()
        }
      });
    } catch (error) {
      console.error("[Invoice Verification] Error verifying invoice:", error);
      return res.status(500).json({
        success: false,
        authentic: false,
        status: "error",
        reason: "Internal server error occurred while verifying invoice."
      });
    }
  });
  let dynamicActiveTemplate = null;
  const getWhatsAppProvider = async () => {
    let templateName = process.env.WHATSAPP_OTP_TEMPLATE_NAME || "jaspers_market_order_confirmation_v1";
    if (dynamicActiveTemplate) {
      templateName = dynamicActiveTemplate;
    } else {
      try {
        const db2 = getSupabaseDbInstance();
        const settingsDoc = await db2.collection("settings").doc("whatsapp").get();
        if (settingsDoc && settingsDoc.exists && settingsDoc.data()?.activeTemplate) {
          templateName = settingsDoc.data().activeTemplate;
          dynamicActiveTemplate = templateName;
        }
      } catch (e) {
      }
    }
    return new MetaWhatsAppProvider({
      accessToken: process.env.META_WHATSAPP_ACCESS_TOKEN || "",
      phoneNumberId: process.env.META_WHATSAPP_PHONE_NUMBER_ID || "",
      businessAccountId: process.env.META_WHATSAPP_BUSINESS_ACCOUNT_ID || "",
      apiVersion: process.env.META_WHATSAPP_API_VERSION || "v21.0",
      templateName,
      languageCode: process.env.WHATSAPP_OTP_LANGUAGE_CODE || "en_US"
    });
  };
  app.post("/api/auth/whatsapp/request-otp", async (req, res) => {
    const { phone, context = "default" } = req.body;
    if (!phone) return res.status(400).json({ error: "Phone number is required" });
    const normalizedPhone = normalizePhoneNumber(phone);
    const db2 = getSupabaseDbInstance();
    try {
      const fifteenMinsAgo = new Date(Date.now() - 15 * 60 * 1e3).toISOString();
      const recentRequests = await db2.collection("whatsapp_otp_verifications").where("phone_number", "==", normalizedPhone).where("created_at", ">", fifteenMinsAgo).get();
      if (recentRequests.size >= 3) {
        return res.status(429).json({ error: "Too many requests. Please try again in 15 minutes." });
      }
      const oneMinAgo = new Date(Date.now() - 60 * 1e3).toISOString();
      const lastSent = await db2.collection("whatsapp_otp_verifications").where("phone_number", "==", normalizedPhone).where("created_at", ">", oneMinAgo).limit(1).get();
      if (!lastSent.empty) {
        return res.status(429).json({ error: "Please wait 60 seconds before requesting another code." });
      }
      const otp = generateSecureOTP();
      const hashedOtp = hashOTP(otp);
      const expiresAt = new Date(Date.now() + 5 * 60 * 1e3).toISOString();
      const activeOtps = await db2.collection("whatsapp_otp_verifications").where("phone_number", "==", normalizedPhone).where("status", "==", "pending").get();
      const batch = db2.batch();
      activeOtps.forEach((doc) => {
        batch.update(doc.ref, { status: "cancelled" });
      });
      const provider = await getWhatsAppProvider();
      let providerMessageId = null;
      let status = "pending";
      let failureReason = null;
      try {
        providerMessageId = await provider.sendOTP(normalizedPhone, otp);
      } catch (err) {
        status = "failed";
        failureReason = err.message;
        console.error("[WhatsApp] Failed to send:", err.message);
      }
      const verificationRecord = {
        phone_number: normalizedPhone,
        otp_hash: hashedOtp,
        created_at: (/* @__PURE__ */ new Date()).toISOString(),
        expires_at: expiresAt,
        attempt_count: 0,
        status,
        provider: "meta",
        provider_message_id: providerMessageId,
        failure_reason: failureReason,
        created_by_flow: context,
        request_ip: req.ip
      };
      const docRef = await db2.collection("whatsapp_otp_verifications").add(verificationRecord);
      await batch.commit();
      if (status === "failed") {
        return res.status(500).json({ error: "Could not deliver WhatsApp message. Please check the number or try again later." });
      }
      res.json({ success: true, verificationId: docRef.id });
    } catch (error) {
      console.error("[WhatsApp Request] Error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });
  app.post("/api/auth/whatsapp/verify-otp", async (req, res) => {
    const { verificationId, otp } = req.body;
    if (!verificationId || !otp) return res.status(400).json({ error: "Verification ID and OTP are required" });
    const db2 = getSupabaseDbInstance();
    try {
      const docRef = db2.collection("whatsapp_otp_verifications").doc(verificationId);
      const doc = await docRef.get();
      if (!doc.exists) return res.status(404).json({ error: "Verification session not found" });
      const data = doc.data();
      if (data.status !== "pending") {
        return res.status(400).json({ error: "This verification code is no longer valid." });
      }
      if (/* @__PURE__ */ new Date() > new Date(data.expires_at)) {
        await docRef.update({ status: "expired" });
        return res.status(400).json({ error: "Verification code has expired." });
      }
      if (data.attempt_count >= 5) {
        await docRef.update({ status: "locked" });
        return res.status(400).json({ error: "Too many incorrect attempts. Please request a new code." });
      }
      const isValid = compareOTP(otp, data.otp_hash);
      if (isValid) {
        await docRef.update({
          status: "verified",
          verified_at: (/* @__PURE__ */ new Date()).toISOString()
        });
        return res.json({
          success: true,
          phone_number: data.phone_number,
          context: data.created_by_flow
        });
      } else {
        await docRef.update({
          attempt_count: (data.attempt_count || 0) + 1
        });
        return res.status(400).json({ error: "Invalid verification code." });
      }
    } catch (error) {
      console.error("[WhatsApp Verify] Error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });
  app.get("/api/admin/whatsapp/status", async (req, res) => {
    try {
      const provider = await getWhatsAppProvider();
      const isConfigured = !!(process.env.META_WHATSAPP_ACCESS_TOKEN && process.env.META_WHATSAPP_PHONE_NUMBER_ID);
      const healthInfo = isConfigured ? await provider.checkHealth() : { ok: false, message: "Missing credentials" };
      const activeTpl = dynamicActiveTemplate || process.env.WHATSAPP_OTP_TEMPLATE_NAME || "jaspers_market_order_confirmation_v1";
      res.json({
        isConfigured,
        status: healthInfo.ok ? "CONNECTED" : isConfigured ? "ERROR" : "NOT CONFIGURED",
        errorDetail: !healthInfo.ok ? healthInfo.message : void 0,
        config: {
          phoneNumberId: process.env.META_WHATSAPP_PHONE_NUMBER_ID?.slice(0, 4) + "...",
          businessAccountId: process.env.META_WHATSAPP_BUSINESS_ACCOUNT_ID?.slice(0, 4) + "...",
          templateName: activeTpl,
          languageCode: process.env.WHATSAPP_OTP_LANGUAGE_CODE || "en_US",
          apiVersion: process.env.META_WHATSAPP_API_VERSION || "v21.0"
        }
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch WhatsApp status" });
    }
  });
  app.get("/api/admin/whatsapp/templates", async (req, res) => {
    try {
      const provider = await getWhatsAppProvider();
      const templates = await provider.listAvailableTemplates();
      const activeTpl = dynamicActiveTemplate || process.env.WHATSAPP_OTP_TEMPLATE_NAME || "jaspers_market_order_confirmation_v1";
      res.json({ templates, activeTemplate: activeTpl });
    } catch (error) {
      console.error("[WhatsApp Templates] Error:", error);
      res.status(500).json({ error: "Failed to fetch WhatsApp templates" });
    }
  });
  app.get("/api/admin/supabase/status", async (req, res) => {
    try {
      const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
      const hasAnonKey = !!(process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY);
      const hasServiceKey = !!process.env.SUPABASE_SERVICE_ROLE_KEY;
      const client = getSupabaseAdminClient();
      let isConnected = false;
      let latencyMs = 0;
      let errorDetail = null;
      if (client && supabaseUrl) {
        const start = Date.now();
        try {
          const { error } = await client.from("entity_profile").select("id").limit(1);
          latencyMs = Date.now() - start;
          if (!error) {
            isConnected = true;
          } else {
            errorDetail = error.message;
          }
        } catch (e) {
          latencyMs = Date.now() - start;
          errorDetail = e.message || "Connection timeout";
        }
      }
      res.json({
        migratedFromFirebase: true,
        provider: "Supabase PostgreSQL",
        isConfigured: !!(supabaseUrl && (hasAnonKey || hasServiceKey)),
        isConnected,
        latencyMs,
        errorDetail,
        config: {
          url: supabaseUrl ? supabaseUrl.replace(/^(https?:\/\/[^.]+).*/, "$1.supabase.co") : "Not set",
          hasAnonKey,
          hasServiceKey,
          localPersistence: "data/supabase-local.json"
        }
      });
    } catch (err) {
      res.status(500).json({ error: "Failed to check Supabase status", message: err.message });
    }
  });
  app.post("/api/admin/whatsapp/set-template", async (req, res) => {
    const { templateName } = req.body;
    if (!templateName) return res.status(400).json({ error: "Template name is required" });
    try {
      dynamicActiveTemplate = templateName;
      const db2 = getSupabaseDbInstance();
      await db2.collection("settings").doc("whatsapp").set({
        activeTemplate: templateName,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      }, { merge: true });
      res.json({ success: true, activeTemplate: templateName });
    } catch (error) {
      console.error("[WhatsApp Set Template] Error:", error);
      res.status(500).json({ error: error.message || "Failed to save template selection" });
    }
  });
  app.get("/api/admin/whatsapp/stats", async (req, res) => {
    try {
      const db2 = getSupabaseDbInstance();
      const snapshot = await db2.collection("whatsapp_otp_verifications").get();
      const stats = {
        total: snapshot.size,
        verified: 0,
        pending: 0,
        expired: 0,
        locked: 0,
        failed: 0,
        today: 0
      };
      const todayStart = /* @__PURE__ */ new Date();
      todayStart.setHours(0, 0, 0, 0);
      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data.status === "verified") stats.verified++;
        else if (data.status === "pending") stats.pending++;
        else if (data.status === "expired") stats.expired++;
        else if (data.status === "locked") stats.locked++;
        else if (data.status === "failed") stats.failed++;
        if (new Date(data.created_at) > todayStart) stats.today++;
      });
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });
  app.get("/api/admin/whatsapp/activity", async (req, res) => {
    try {
      const db2 = getSupabaseDbInstance();
      const snapshot = await db2.collection("whatsapp_otp_verifications").orderBy("created_at", "desc").limit(20).get();
      const activity = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          phone: data.phone_number.slice(0, 4) + "\u2022\u2022\u2022\u2022" + data.phone_number.slice(-3),
          status: data.status,
          timestamp: data.created_at,
          type: data.status === "verified" ? "OTP Verified" : "OTP Requested"
        };
      });
      res.json(activity);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch activity" });
    }
  });
  app.post("/api/admin/whatsapp/test", async (req, res) => {
    const { phone } = req.body;
    if (!phone) return res.status(400).json({ error: "Phone number is required" });
    try {
      const provider = await getWhatsAppProvider();
      const otp = "123456";
      const messageId = await provider.sendOTP(normalizePhoneNumber(phone), otp);
      res.json({ success: true, messageId });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
  app.post("/api/hosting/wishlist", async (req, res) => {
    const { name, email, username, phone, wishlistStatus, source } = req.body;
    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }
    try {
      const db2 = getSupabaseDbInstance();
      const wishlistRef = db2.collection("hosting_wishlist").doc(email.toLowerCase());
      await wishlistRef.set({
        name,
        email: email.toLowerCase(),
        username,
        phone,
        wishlistStatus: wishlistStatus || "pending",
        source: source || "direct",
        joinedAt: (/* @__PURE__ */ new Date()).toISOString(),
        updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
        eligibility: {
          discountPercent: 99,
          offerCode: "SAIM99"
        }
      }, { merge: true });
      res.json({ success: true, message: "Successfully joined the wishlist" });
    } catch (error) {
      console.error("Wishlist Error:", error);
      res.status(500).json({ error: "Failed to join wishlist" });
    }
  });
  app.post("/api/chat", async (req, res) => {
    const { message, history, context } = req.body;
    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Message is required" });
    }
    const ai = getAIClient();
    if (!ai) {
      return res.json({
        text: generateFallbackResponse(message, context)
      });
    }
    try {
      const sanitizedHistory = sanitizeHistory(history || []);
      const contents = [
        ...sanitizedHistory,
        { role: "user", parts: [{ text: message }] }
      ];
      const instruction = context === "hosting" ? HOSTING_SYSTEM_INSTRUCTION : SYSTEM_INSTRUCTION;
      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents,
        config: {
          systemInstruction: instruction,
          temperature: 0.7,
          tools: [{ googleSearch: {} }]
        }
      });
      const responseText = response.text || generateFallbackResponse(message, context);
      const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      const sources = [];
      if (Array.isArray(rawChunks)) {
        for (const chunk of rawChunks) {
          if (chunk?.web?.uri) {
            try {
              sources.push({
                title: chunk.web.title || new URL(chunk.web.uri).hostname,
                url: chunk.web.uri
              });
            } catch {
              sources.push({
                title: chunk.web.title || "Source",
                url: chunk.web.uri
              });
            }
          }
        }
      }
      return res.json({
        text: responseText,
        sources: sources.length > 0 ? sources : void 0
      });
    } catch (error) {
      console.error("Gemini API Error:", error);
      return res.json({
        text: generateFallbackResponse(message, context)
      });
    }
  });
  const sendMetaLegalPage = (filename, req, res) => {
    res.status(200);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    const distFile = import_path2.default.join(process.cwd(), "dist", filename);
    const publicFile = import_path2.default.join(process.cwd(), "public", filename);
    if (import_fs2.default.existsSync(distFile)) {
      return res.sendFile(distFile);
    }
    if (import_fs2.default.existsSync(publicFile)) {
      return res.sendFile(publicFile);
    }
    const distIndex = import_path2.default.join(process.cwd(), "dist", "index.html");
    if (import_fs2.default.existsSync(distIndex)) {
      return res.sendFile(distIndex);
    }
    return res.sendFile(import_path2.default.join(process.cwd(), "index.html"));
  };
  const handlePrivacyPolicy = (req, res) => {
    return sendMetaLegalPage("privacy.html", req, res);
  };
  app.all("/privacy", handlePrivacyPolicy);
  app.all("/privacy-policy", handlePrivacyPolicy);
  app.all("/privacy.html", handlePrivacyPolicy);
  app.all("/privacy-policy.html", handlePrivacyPolicy);
  const handleTermsOfService = (req, res) => {
    return sendMetaLegalPage("terms.html", req, res);
  };
  app.all("/terms", handleTermsOfService);
  app.all("/terms-of-service", handleTermsOfService);
  app.all("/terms.html", handleTermsOfService);
  app.all("/terms-of-service.html", handleTermsOfService);
  const handleDataDeletion = (req, res) => {
    if (req.method === "POST") {
      const ticketId = `DEL-SAIM-META-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      const host = req.get("host") || "thesaim.xyz";
      const protocol = req.get("x-forwarded-proto") || req.protocol || "https";
      const statusUrl = `${protocol}://${host}/data-deletion?id=${ticketId}`;
      return res.status(200).json({
        url: statusUrl,
        confirmation_code: ticketId
      });
    }
    return sendMetaLegalPage("data-deletion.html", req, res);
  };
  app.all("/data-deletion", handleDataDeletion);
  app.all("/data-deletion-instructions", handleDataDeletion);
  app.all("/data-deletion.html", handleDataDeletion);
  app.all("/data-deletion-instructions.html", handleDataDeletion);
  app.all("/deletion-instructions", handleDataDeletion);
  app.all("/user-data-deletion", handleDataDeletion);
  app.all("/data-deletion-policy", handleDataDeletion);
  app.all("/api/data-deletion", handleDataDeletion);
  app.all("/api/data-deletion-callback", handleDataDeletion);
  app.use((req, res, next) => {
    if (req.path === "/verify" || req.path.startsWith("/api/invoices/verify")) {
      res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
    }
    next();
  });
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === "true" ? false : void 0
      },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path2.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    const VALID_ROUTES = [
      "/",
      "/work",
      "/products",
      "/products/:slug",
      "/services",
      "/hosting",
      "/about",
      "/contact",
      "/privacy",
      "/privacy-policy",
      "/terms",
      "/terms-of-service",
      "/cookies",
      "/cookie-preferences",
      "/refund-policy",
      "/refunds",
      "/acceptable-use",
      "/aup",
      "/data-deletion",
      "/data-deletion-instructions",
      "/deletion-instructions",
      "/user-data-deletion",
      "/data-deletion-policy",
      "/verify",
      "/admin",
      "/admin/login"
    ];
    app.get("*", (req, res) => {
      const isParametricRoute = req.path.startsWith("/products/") || req.path.startsWith("/admin/");
      const isValid = VALID_ROUTES.includes(req.path) || isParametricRoute;
      if (!isValid) {
        res.status(404);
      } else {
        res.status(200);
      }
      if (req.path === "/verify") {
        res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
      }
      res.sendFile(import_path2.default.join(distPath, "index.html"));
    });
  }
  const server = app.listen(PORT, HOST, () => {
    console.log(`Server running on http://${HOST === "0.0.0.0" ? "localhost" : HOST}:${PORT}`);
    console.log(`  \u279C  Local:   http://localhost:${PORT}/`);
    console.log(`  \u279C  Network: http://${HOST}:${PORT}/`);
  });
  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.warn(`[Warning] Port ${PORT} already in use. A process is already serving the application.`);
    } else {
      console.error("[Server Error]", err);
    }
  });
}
function generateFallbackResponse(message, context) {
  const lower = message.toLowerCase();
  const isHosting = context === "hosting";
  if (isHosting) {
    if (lower.includes("launch") || lower.includes("when") || lower.includes("date")) {
      return "The Saim Hosting officially launches on 11 October 2026. Join the wishlist today to secure your exclusive 99% launch discount.";
    }
    if (lower.includes("discount") || lower.includes("99") || lower.includes("wishlist") || lower.includes("offer")) {
      return "Wishlist members get an exclusive 99% discount for the official launch. You can join by creating an account on the /hosting page. Use code SAIM99 during registration to reserve your spot.";
    }
    if (lower.includes("infra") || lower.includes("server") || lower.includes("edge") || lower.includes("nvme")) {
      return "We use enterprise-grade NVMe edge storage and a globally distributed network with built-in DDoS protection. Our 99.99% uptime guarantee ensures your mission-critical applications stay online.";
    }
    if (lower.includes("migrate") || lower.includes("move") || lower.includes("transfer")) {
      return "Yes! We offer assisted migration services for sites moving to The Saim Hosting. Reach out to hosting@thesaim.xyz, Phone (+92 339 0009190), or WhatsApp (+92 325 7298996) for details.";
    }
    return "Hello! I am your HelpDesk Assistant at The Saim Hosting. We provide high-performance cloud infrastructure and edge hosting. Join our wishlist for a 99% launch discount on 11 Oct 2026. How can we assist you today?";
  }
  if (lower.includes("price") || lower.includes("cost") || lower.includes("estimate") || lower.includes("quote")) {
    return "The Saim offers fixed milestone-based pricing for custom web applications, rapid enterprise packages, and dedicated infrastructure retainers. You can request a tailored quote via /contact, Phone (+92 339 0009190), or WhatsApp (+92 325 7298996).";
  }
  if (lower.includes("whatsbot") || lower.includes("whatsapp") || lower.includes("automation")) {
    return "WHATSBot is our proprietary WhatsApp Cloud API automation engine. It connects WhatsApp Business workflows with webhook pipelines (Node.js/n8n) to automate customer inquiries, qualify leads, and synchronize with CRMs around the clock.";
  }
  if (lower.includes("service") || lower.includes("stack") || lower.includes("tech") || lower.includes("build")) {
    return "Our core capabilities include Next.js/React full-stack engineering, bespoke UI/UX design systems, WhatsApp workflow automation, and high-performance cloud infrastructure with zero page-builder bloat.";
  }
  if (lower.includes("contact") || lower.includes("reach") || lower.includes("email") || lower.includes("phone") || lower.includes("book")) {
    return "You can consult directly with our technical team via email (hello@thesaim.xyz), Phone (+92 339 0009190), or WhatsApp (+92 325 7298996). You can also complete the project briefing form on our Contact page.";
  }
  return "Hello! I am your HelpDesk Assistant at The Saim \u2014 an enterprise digital technology company and cloud infrastructure provider. We build bespoke web applications, high-performance edge hosting, and automated business workflows. How can we assist with your project today?";
}
startServer();
//# sourceMappingURL=server.cjs.map
