import * as path from "jsr:@std/path";
import type { BinInfo, ClashManifest, VersionManifest } from "./types.ts";
import { mapArch } from "./platform.ts";
import {
  extractVersionFromAssetList,
  fetchText,
  isValidVersion,
  normalizeVersion,
} from "./versions.ts";
import type { DebugLog } from "./download.ts";

export interface BinaryResolverOptions {
  versionManifest: VersionManifest;
  sidecarHost: string;
  platform: string;
  arch: string;
  workspaceRoot: string;
  debugLog?: DebugLog;
}

export function createBinaryResolvers(options: BinaryResolverOptions) {
  const { versionManifest, sidecarHost, platform, arch, workspaceRoot } =
    options;
  const debugLog = options.debugLog ?? (() => {});

  const clashMetaManifest: ClashManifest = {
    URL_PREFIX:
      `https://github.com/MetaCubeX/mihomo/releases/download/${versionManifest.latest.mihomo}`,
    VERSION: versionManifest.latest.mihomo,
    ARCH_MAPPING: versionManifest.arch_template.mihomo,
  };

  function targetName(name: string): string {
    return `${name}-${sidecarHost}${platform === "win32" ? ".exe" : ""}`;
  }

  function withMappedAsset(manifest: ClashManifest): {
    version?: string;
    assetName: string;
  } {
    const version = manifest.VERSION ?? manifest.BACKUP_LATEST_DATE;
    const assetName = manifest.ARCH_MAPPING[mapArch(platform, arch)]
      .replace("{}", version!);
    return { version, assetName };
  }

  function getClashMetaInfo(): BinInfo {
    const { URL_PREFIX } = clashMetaManifest;
    const { version, assetName } = withMappedAsset(clashMetaManifest);
    const isWin = platform === "win32";
    return {
      name: "mihomo",
      version,
      targetFile: targetName("mihomo"),
      exeFile: `${assetName}${isWin ? ".exe" : ""}`,
      tmpFile: assetName,
      downloadURL: `${URL_PREFIX}/${assetName}`,
    };
  }

  async function getNyanpasuServiceInfo(): Promise<BinInfo> {
    const manifestPath = path.join(
      workspaceRoot,
      "backend/nyanpasu-runtime/nyanpasu_service/Cargo.toml",
    );
    const manifest = await Deno.readTextFile(manifestPath);
    const match = manifest.match(
      /^\[package\][^[]*?^version\s*=\s*"([^"]+)"/ms,
    );
    if (!match) {
      throw new Error(
        `failed to parse nyanpasu-service version from ${manifestPath}`,
      );
    }
    const version = `v${match[1]}`;
    debugLog(`nyanpasu-service version: ${version}`);
    const serviceRepo = "libnyanpasu/nyanpasu-runtime";
    const isWin = sidecarHost.includes("windows");
    const urlExt = isWin ? "zip" : "tar.gz";
    const name = "nyanpasu-service";
    return {
      name,
      version,
      targetFile: `mimo-service-${sidecarHost}${isWin ? ".exe" : ""}`,
      exeFile: `${name}${isWin ? ".exe" : ""}`,
      tmpFile: `${name}-${version}-${sidecarHost}.${urlExt}`,
      downloadURL:
        `https://github.com/${serviceRepo}/releases/download/${version}/${name}-${sidecarHost}.${urlExt}`,
    };
  }

  return {
    mihomo: getClashMetaInfo,
    nyanpasuService: getNyanpasuServiceInfo,
  };
}
