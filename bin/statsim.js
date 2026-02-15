#!/usr/bin/env node
import { parse, compile, free } from '@statsim/compiler'
import { readFileSync } from 'fs'

const args = process.argv.slice(2)

if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
  console.log(`
statsim CLI

Usage:
  statsim compile <file.sm> [--target=tfpjs|pymc|stan|z3]
  statsim run <file.sm> [--target=tfpjs] [--data=data.json]
  statsim --version
  statsim --help

Examples:
  statsim compile model.sm
  statsim compile model.sm --target=pymc
  statsim run model.sm
  statsim run model.sm --data=observations.json
`)
  process.exit(0)
}

if (args[0] === '--version' || args[0] === '-v') {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)))
  console.log(pkg.version)
  process.exit(0)
}

if (args[0] === 'compile') {
  const file = args[1]
  if (!file) {
    console.error('Error: No input file specified')
    process.exit(1)
  }

  const target = args.find(a => a.startsWith('--target='))?.split('=')[1] || 'tfpjs'

  try {
    const source = readFileSync(file, 'utf-8')
    const handle = await parse(source)
    const result = compile(handle, { target })
    free(handle)
    console.log(result.code)
  } catch (error) {
    console.error('Compilation error:', error.message)
    process.exit(1)
  }
} else if (args[0] === 'run') {
  const { run } = await import('@statsim/engine')
  const file = args[1]
  if (!file) {
    console.error('Error: No input file specified')
    process.exit(1)
  }

  const target = args.find(a => a.startsWith('--target='))?.split('=')[1] || 'tfpjs'
  const dataFile = args.find(a => a.startsWith('--data='))?.split('=')[1]

  try {
    const source = readFileSync(file, 'utf-8')
    const data = dataFile ? JSON.parse(readFileSync(dataFile, 'utf-8')) : {}
    const result = await run(source, data, { target })
    console.log(JSON.stringify(result, null, 2))
  } catch (error) {
    console.error('Error:', error.message)
    process.exit(1)
  }
} else {
  console.error(`Unknown command: ${args[0]}`)
  console.error('Run "statsim --help" for usage information')
  process.exit(1)
}
