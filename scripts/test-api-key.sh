#!/bin/bash

# API Key 测试脚本
# 使用方法: ./scripts/test-api-key.sh YOUR_API_KEY

if [ -z "$1" ]; then
  echo "错误: 请提供 API Key"
  echo "使用方法: ./scripts/test-api-key.sh YOUR_API_KEY"
  exit 1
fi

API_KEY=$1
BASE_URL=${2:-"http://localhost:3000"}

echo "=========================================="
echo "API Key 功能测试"
echo "=========================================="
echo "API Key: ${API_KEY:0:8}...${API_KEY: -4}"
echo "Base URL: $BASE_URL"
echo ""

# 测试 1: 获取数据库列表
echo "测试 1: 获取数据库列表"
echo "----------------------------------------"
curl -s -X GET "$BASE_URL/api/databases" \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" | jq '.'
echo ""

# 测试 2: 获取用户列表（需要 SUPER_ADMIN 权限）
echo "测试 2: 获取用户列表（需要 SUPER_ADMIN 权限）"
echo "----------------------------------------"
curl -s -X GET "$BASE_URL/api/users" \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" | jq '.'
echo ""

# 测试 3: 无效的 API Key
echo "测试 3: 使用无效的 API Key"
echo "----------------------------------------"
curl -s -X GET "$BASE_URL/api/databases" \
  -H "Authorization: Bearer invalid_key" \
  -H "Content-Type: application/json" | jq '.'
echo ""

# 测试 4: 缺少 Authorization header
echo "测试 4: 缺少 Authorization header"
echo "----------------------------------------"
curl -s -X GET "$BASE_URL/api/databases" \
  -H "Content-Type: application/json" | jq '.'
echo ""

echo "=========================================="
echo "测试完成"
echo "=========================================="
