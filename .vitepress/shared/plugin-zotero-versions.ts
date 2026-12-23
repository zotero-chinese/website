interface ReleaseVersionLike {
  targetZoteroVersion: string
}

/** 汇总插件所有发布版声明兼容的 Zotero 版本号（升序、去重） */
export function pluginZoteroVersions(releases: ReleaseVersionLike[]): string[] {
  const versions = new Set<string>()
  for (const release of releases) {
    for (const version of release.targetZoteroVersion.split(',')) {
      const trimmed = version.trim()
      if (trimmed) versions.add(trimmed)
    }
  }
  return [...versions].sort((a, b) => Number(a) - Number(b))
}
