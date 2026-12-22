import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const localPath = path.resolve(here, '../../config.local.json');
const examplePath = path.resolve(here, '../../config.example.json');

function loadLocalConfig() {
  if (!fs.existsSync(localPath)) {
    throw new Error(
      `缺少配置文件 ${localPath}。请复制 config.example.json 为 config.local.json 后填写。示例见 ${examplePath}`,
    );
  }
  try {
    return JSON.parse(fs.readFileSync(localPath, 'utf8'));
  } catch (err) {
    throw new Error(`无法读取 config.local.json：${err.message}`);
  }
}

function required(cfg, key) {
  const v = cfg[key];
  if (v === undefined || v === null || v === '') {
    throw new Error(`config.local.json 缺少字段 ${key}`);
  }
  return v;
}

const fileConfig = loadLocalConfig();

export const config = {
  port: Number(required(fileConfig, 'port')),
  mongoUri: String(required(fileConfig, 'mongoUri')),
  jwtSecret: String(required(fileConfig, 'jwtSecret')),
  jwtExpiresIn: String(required(fileConfig, 'jwtExpiresIn')),
  nodeEnv: String(required(fileConfig, 'nodeEnv')),
  clientOrigin: String(required(fileConfig, 'clientOrigin')),
};
