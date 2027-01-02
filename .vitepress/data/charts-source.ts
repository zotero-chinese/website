/* eslint-disable no-console */
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import type { ChartsData } from '../shared/site-data.ts'

const local_path = path.resolve('.vitepress/data/raw/charts.json')
const remote_path =
  'https://raw.githubusercontent.com/zotero-chinese/zotero-plugins/gh-pages/dist/charts.json'

export async function loadCharts(): Promise<ChartsData> {
  if (existsSync(local_path)) {
    return JSON.parse(readFileSync(local_path).toString()) as ChartsData
  } else {
    console.log('Local charts.json not found, will fetch from remote')
    return (await fetch(remote_path)).json() as unknown as ChartsData
  }
}
