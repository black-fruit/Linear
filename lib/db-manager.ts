import { Client } from 'pg'
import { nanoid } from 'nanoid'

export async function createDatabase(dbName: string) {
  const client = new Client({
    host: process.env.PG_ADMIN_HOST,
    port: parseInt(process.env.PG_ADMIN_PORT || '5432'),
    user: process.env.PG_ADMIN_USER,
    password: process.env.PG_ADMIN_PASSWORD,
    database: 'postgres'
  })

  try {
    await client.connect()
    // 检查数据库是否已存在
    const checkResult = await client.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [dbName]
    )
    
    if (checkResult.rows.length === 0) {
      await client.query(`CREATE DATABASE "${dbName}"`)
    }
  } catch (error) {
    console.error('Create database error:', error)
    throw error
  } finally {
    await client.end()
  }
}

export async function createDatabaseUser(username: string, password: string, dbName: string) {
  const client = new Client({
    host: process.env.PG_ADMIN_HOST,
    port: parseInt(process.env.PG_ADMIN_PORT || '5432'),
    user: process.env.PG_ADMIN_USER,
    password: process.env.PG_ADMIN_PASSWORD,
    database: 'postgres'
  })

  try {
    await client.connect()
    
    // 检查用户是否已存在
    const checkUser = await client.query(
      `SELECT 1 FROM pg_roles WHERE rolname = $1`,
      [username]
    )
    
    if (checkUser.rows.length === 0) {
      await client.query(`CREATE USER "${username}" WITH PASSWORD '${password}'`)
    }
    
    await client.query(`GRANT ALL PRIVILEGES ON DATABASE "${dbName}" TO "${username}"`)
    
    // 连接到新数据库并授予 schema 权限
    const dbClient = new Client({
      host: process.env.PG_ADMIN_HOST,
      port: parseInt(process.env.PG_ADMIN_PORT || '5432'),
      user: process.env.PG_ADMIN_USER,
      password: process.env.PG_ADMIN_PASSWORD,
      database: dbName
    })
    
    try {
      await dbClient.connect()
      await dbClient.query(`GRANT ALL ON SCHEMA public TO "${username}"`)
      await dbClient.query(`GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO "${username}"`)
      await dbClient.query(`GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO "${username}"`)
      await dbClient.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO "${username}"`)
      await dbClient.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO "${username}"`)
    } finally {
      await dbClient.end()
    }
  } catch (error) {
    console.error('Create user error:', error)
    throw error
  } finally {
    await client.end()
  }
}

export async function executeQuery(connectionString: string, query: string, params?: any[]) {
  const client = new Client({ connectionString })
  
  try {
    await client.connect()
    const result = params ? await client.query(query, params) : await client.query(query)
    return result
  } finally {
    await client.end()
  }
}

export function generateCredentials() {
  const username = `user_${nanoid(8)}`
  const password = nanoid(16)
  return { username, password }
}

export function buildConnectionString(host: string, port: number, dbName: string, username: string, password: string) {
  return `postgresql://${username}:${password}@${host}:${port}/${dbName}`
}
