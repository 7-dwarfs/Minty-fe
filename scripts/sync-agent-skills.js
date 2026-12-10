/**
 * 에이전트 스킬 원본(.agents/skills)을 Claude Code용 복사본(.claude/skills)과 같게 맞춥니다.
 *
 * Codex와 Gemini CLI는 .agents/skills를 바로 읽지만, Claude Code는 .claude/skills만 읽습니다.
 * 팀원 대부분이 Windows를 쓰고 Windows의 git은 기본 설정에서 심볼릭 링크를 일반 파일로 받기 때문에,
 * 링크 대신 복사본을 커밋합니다. Node.js만 있으면 Windows와 macOS에서 같은 명령으로 실행됩니다.
 *
 *   node scripts/sync-agent-skills.js          복사본을 원본과 같게 만듭니다
 *   node scripts/sync-agent-skills.js --check  다른 곳을 보여 주고, 다르면 종료 코드 1로 끝납니다
 *
 * 저장소 안 어느 폴더에서 실행해도 됩니다. 규칙: docs/CONTRIBUTING.md 2절 "AI 에이전트"
 */
import { Buffer } from 'node:buffer'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'

const SOURCE = path.join('.agents', 'skills')
const TARGET = path.join('.claude', 'skills')

// 운영체제가 만드는 파일은 비교하거나 복사하지 않습니다.
const IGNORED_FILE_NAMES = new Set(['.DS_Store', 'Thumbs.db', 'desktop.ini'])

function main() {
  const checkOnly = process.argv.slice(2).includes('--check')
  const root = findRepositoryRoot()
  const source = path.join(root, SOURCE)
  const target = path.join(root, TARGET)

  const differences = compare(source, target)
  if (differences.length === 0) {
    console.log(`스킬 복사본이 원본과 같습니다: ${TARGET} = ${SOURCE}`)
    return
  }

  if (checkOnly) {
    console.log("스킬 복사본이 원본과 다릅니다. 'node scripts/sync-agent-skills.js'를 실행해 주세요.")
    differences.forEach((difference) => console.log(`  ${difference}`))
    process.exitCode = 1
    return
  }

  const copiedFileCount = mirror(source, target)
  console.log(`스킬 복사본을 원본과 같게 맞췄습니다 (파일 ${copiedFileCount}개). 바뀐 내용:`)
  differences.forEach((difference) => console.log(`  ${difference}`))
}

/** 현재 폴더에서 위로 올라가며 .agents/skills가 있는 폴더를 찾습니다. */
function findRepositoryRoot() {
  let current = process.cwd()
  for (;;) {
    if (isDirectory(path.join(current, SOURCE))) {
      return current
    }
    const parent = path.dirname(current)
    if (parent === current) {
      break
    }
    current = parent
  }
  console.error(`스킬 원본 폴더(${SOURCE})를 찾지 못했습니다. 저장소 안에서 실행해 주세요.`)
  process.exit(2)
}

function isDirectory(directory) {
  try {
    return fs.statSync(directory).isDirectory()
  } catch {
    return false
  }
}

function isSymbolicLink(file) {
  try {
    return fs.lstatSync(file).isSymbolicLink()
  } catch {
    return false
  }
}

function compare(source, target) {
  const sourceFiles = listFiles(source)
  const targetFiles = isDirectory(target) && !isSymbolicLink(target) ? listFiles(target) : new Map()

  const allPaths = [...new Set([...sourceFiles.keys(), ...targetFiles.keys()])].sort()
  const differences = []
  for (const relativePath of allPaths) {
    const sourceFile = sourceFiles.get(relativePath)
    const targetFile = targetFiles.get(relativePath)
    if (targetFile === undefined) {
      differences.push(`복사본에 없음: ${relativePath}`)
    } else if (sourceFile === undefined) {
      differences.push(`원본에 없음(복사본에서 지울 파일): ${relativePath}`)
    } else if (!sameContent(sourceFile, targetFile)) {
      differences.push(`내용이 다름: ${relativePath}`)
    }
  }
  return differences
}

/** 폴더 안의 모든 파일을 "스킬 이름/파일" 형태의 상대 경로(구분자 /)로 모읍니다. */
function listFiles(directory) {
  const files = new Map()
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const file = path.join(current, entry.name)
      if (entry.isDirectory()) {
        walk(file)
      } else if (entry.isFile() && !IGNORED_FILE_NAMES.has(entry.name)) {
        files.set(path.relative(directory, file).split(path.sep).join('/'), file)
      }
    }
  }
  walk(directory)
  return new Map([...files.entries()].sort(([first], [second]) => (first < second ? -1 : 1)))
}

/** Windows의 git이 줄바꿈을 CRLF로 바꿔 받아도 같은 파일로 봅니다. */
function sameContent(first, second) {
  return normalizeLineEndings(fs.readFileSync(first)).equals(normalizeLineEndings(fs.readFileSync(second)))
}

function normalizeLineEndings(content) {
  // latin1은 바이트 하나를 문자 하나로 옮기므로, 다른 바이트를 바꾸지 않고 CRLF만 LF로 바꿉니다.
  return Buffer.from(content.toString('latin1').replaceAll('\r\n', '\n'), 'latin1')
}

/** 복사본 폴더를 지우고 원본을 그대로 복사합니다. 복사본 폴더가 링크이면 링크만 지웁니다. */
function mirror(source, target) {
  deleteTarget(target)
  const sourceFiles = listFiles(source)
  for (const [relativePath, sourceFile] of sourceFiles) {
    const copy = path.join(target, ...relativePath.split('/'))
    fs.mkdirSync(path.dirname(copy), { recursive: true })
    fs.copyFileSync(sourceFile, copy)
  }
  return sourceFiles.size
}

function deleteTarget(target) {
  let stats
  try {
    stats = fs.lstatSync(target)
  } catch {
    return
  }
  if (stats.isSymbolicLink() || stats.isFile()) {
    fs.unlinkSync(target)
    return
  }
  fs.rmSync(target, { recursive: true })
}

main()
