const fs = require("fs");
const path = require("path");

// run this script from /ai-chat-clean/backend
const root = process.cwd();
const srcDir = path.join(root, "src");
const backendServicesDir = path.join(root, "backend", "services");

// definition: target directory → list of files that should live there
const mapping = {
  "agent": ["runTask.ts"],
  "agentTools": [
    "AgentExecutor.ts", "codeExecutor.ts", "codeOperations.ts", "fileOperations.ts",
    "fileTools.ts", "masterRegistry.ts", "memoryOperations.ts", "memoryStore.ts",
    "registry.ts", "searchTool.ts", "systemOperations.ts", "weatherTool.ts",
    "webOperations.ts", "workspaceManager.ts", "youtubeTool.ts"
  ],
  "core": ["pipeline.ts"],
  "hands": ["aider.ts"],
  "judge": ["prompt.ts", "run.ts"],
  "middleware": ["cors.ts", "errorHandler.ts", "persistHook.ts",
                 "scoreHook.ts", "signalsHook.ts", "validation.ts"],
  "models": ["Agent.ts", "Conversation.ts", "Message.ts", "User.ts"],
  "policy": ["cron.ts"],
  "router": ["bandit.ts"],
  "routes": ["feedback.ts", "index.ts", "livekit.ts", "memory.ts",
             "meta-router.ts", "status.ts", "tools.ts", "tts.ts", "workspace.ts"],
  "scoring": ["infer.ts"],
  "services": [
    "agentIntegration.ts", "agent_memory_integration.ts", "agentWorkspaceIntegration.ts",
    "index.ts",
     'src/services/chatService.ts',
     'src/services/fileEditorService.ts',
     'src/services/intentAnalysisSystem.ts',
     'src/services/memory_compression_system.ts',
     'src/services/openRouterService.ts',
     'src/services/paradox_handling_system.ts',
     'src/services/simpleProjectService.ts',
     'src/services/smartWebCheckSystem.ts',
     'src/services/terminalService.ts',
     'src/services/UnifiedMemorySystem.ts',
    "metaRouterSystem.ts", "projectIndexingSystem.ts", "slavikFeedbackLearningSystem.ts",
    "textWorkspaceSystem.ts"
  ],
  "signals": ["collect.ts"],
  "store": ["episodes.ts"],
  "types": ["agent.ts", "agentTypes.ts", "express.ts", "index.ts", "tools.ts"]
};

// helper to find a file anywhere under srcDir
function findFile(dir, file) {
  const items = fs.readdirSync(dir);
  for (const item of items) {
    const full = path.join(dir, item);
    if (fs.statSync(full).isDirectory()) {
      const res = findFile(full, file);
      if (res) return res;
    } else if (item === file) {
      return full;
    }
  }
  return null;
}

// move file if found in src and not already in proper place
function moveToTarget(file, targetFolder) {
  const current = findFile(srcDir, file);
  if (!current) {
    console.warn(`⚠️  File not found: ${file}`);
    return;
  }
  const destinationDir = path.join(srcDir, targetFolder);
  if (!fs.existsSync(destinationDir)) fs.mkdirSync(destinationDir, { recursive: true });
  const target = path.join(destinationDir, file);
  if (current === target) {
    console.log(`✔ ${file} is already in ${targetFolder}`);
    return;
  }
  fs.renameSync(current, target);
  console.log(`➡ Moved ${file} → ${targetFolder}/`);
}

// remove leftover compiled .js duplicates in backend/services
if (fs.existsSync(backendServicesDir)) {
  fs.readdirSync(backendServicesDir).forEach((fname) => {
    if (fname.endsWith(".js")) {
      console.log(`🗑 Deleting stale compiled JS: ${fname}`);
      fs.unlinkSync(path.join(backendServicesDir, fname));
    }
  });
}

// perform moves for each file based on mapping
Object.entries(mapping).forEach(([folder, files]) => {
  files.forEach((fname) => moveToTarget(fname, folder));
});

console.log("✅ Reorganisation complete.");

