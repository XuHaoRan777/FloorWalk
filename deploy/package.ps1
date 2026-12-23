<#
.SYNOPSIS
在 Win11 本机构建 FloorWalk 镜像并导出为 tar 包，供上传服务器后 docker load。

.DESCRIPTION
构建上下文都是仓库根（根目录 .dockerignore 排除依赖、构建产物和各端 .env）。产物平铺在 deploy/，与服务器 /home/apps/floorwalk/ 一致：
  api     -> deploy/floorwalk-api.tar     （镜像 floorwalk-api:latest，NestJS API）
  web     -> deploy/floorwalk-web.tar     （镜像 floorwalk-web:latest，Caddy + Web 管理台静态文件）
  mobile  -> deploy/floorwalk-mobile.tar  （镜像 floorwalk-mobile:latest，Caddy + Expo Web 静态文件）
不带参数时三个都打。新包先写入临时文件，导出成功后才替换旧包；任一步失败旧包保留。
web 打包时只从 deploy/.env 读取 VITE_* 键，mobile 只读取 EXPO_PUBLIC_* 键，作为构建参数写进前端 JS（只能是公开地址）；
其余键（数据库、密钥等）脚本不读取、不打印；镜像里也不包含任何 .env。

.PARAMETER Targets
要打包的目标：api、web、mobile，可多个；省略时全部。

.PARAMETER SkipBuild
跳过构建，只把本机已有镜像导出为 tar。

.PARAMETER Mirror
基础镜像改用国内镜像源（docker.m.daocloud.io）。Docker Hub 拉取失败时脚本也会自动用镜像源重试一次。

.EXAMPLE
.\deploy\package.ps1
.\deploy\package.ps1 api
.\deploy\package.ps1 web mobile -Mirror
.\deploy\package.ps1 -SkipBuild
#>
[CmdletBinding()]
param(
    [Parameter(Position = 0, ValueFromRemainingArguments = $true)]
    [ValidateSet("api", "web", "mobile")]
    [string[]]$Targets = @("api", "web", "mobile"),
    [switch]$SkipBuild,
    [switch]$Mirror
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
# 控制台按 UTF-8 输出，避免中文提示在旧控制台代码页下乱码。
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$DeployDir = $PSScriptRoot
$RepoRoot = Split-Path -Parent $DeployDir
$MirrorPrefix = "docker.m.daocloud.io/library/"

# 每个目标的 Dockerfile、镜像名、产物位置、可替换的基础镜像（构建参数名 -> 默认镜像），
# 以及从 deploy/.env 读取的公开构建参数前缀和必填键。
$Definitions = @{
    api    = @{
        Dockerfile = Join-Path $RepoRoot "apps/api/Dockerfile"
        Image      = "floorwalk-api:latest"
        Output     = Join-Path $DeployDir "floorwalk-api.tar"
        Bases      = [ordered]@{ NODE_IMAGE = "node:24-alpine" }
        ArgPrefix  = $null
        Required   = @()
    }
    web    = @{
        Dockerfile = Join-Path $RepoRoot "apps/web/Dockerfile"
        Image      = "floorwalk-web:latest"
        Output     = Join-Path $DeployDir "floorwalk-web.tar"
        Bases      = [ordered]@{ NODE_IMAGE = "node:24-alpine"; CADDY_IMAGE = "caddy:2-alpine" }
        ArgPrefix  = "VITE_"
        Required   = @("VITE_API_BASE_URL")
    }
    mobile = @{
        Dockerfile = Join-Path $RepoRoot "apps/mobile/Dockerfile"
        Image      = "floorwalk-mobile:latest"
        Output     = Join-Path $DeployDir "floorwalk-mobile.tar"
        Bases      = [ordered]@{ NODE_IMAGE = "node:24-alpine"; CADDY_IMAGE = "caddy:2-alpine" }
        ArgPrefix  = "EXPO_PUBLIC_"
        Required   = @("EXPO_PUBLIC_API_BASE_URL")
    }
}

<#
.SYNOPSIS
从 deploy/.env 只挑出指定前缀的 KEY=VALUE 行，返回 docker build 的 --build-arg 参数列表。
其他键一律跳过，不保存也不输出；值去掉首尾空白和成对的外层引号。文件缺失或缺必填键时抛出异常。
#>
function Get-PublicBuildArgs([string]$Prefix, [string[]]$Required) {
    $path = Join-Path $DeployDir ".env"
    if (-not (Test-Path -LiteralPath $path)) {
        throw "缺少 $path：复制 deploy/.env.example 为 deploy/.env 并填写后再打包。"
    }
    $result = @()
    $keys = @()
    foreach ($line in Get-Content -LiteralPath $path -Encoding UTF8) {
        $trimmed = $line.Trim()
        if ($trimmed -eq "" -or $trimmed.StartsWith("#")) { continue }
        if (-not $trimmed.StartsWith($Prefix)) { continue }
        $index = $trimmed.IndexOf("=")
        if ($index -lt 1) { throw "deploy/.env 中 $Prefix 开头的行格式错误。" }
        $key = $trimmed.Substring(0, $index).Trim()
        $value = $trimmed.Substring($index + 1).Trim()
        if ($value.Length -ge 2 -and (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'")))) {
            $value = $value.Substring(1, $value.Length - 2)
        }
        if ($value -match "[<>]") { throw "deploy/.env 的 $key 还是模板占位符（含 < >），填真实值或留空后再打包。" }
        $result += @("--build-arg", "$key=$value")
        if ($value -ne "") { $keys += $key }
    }
    foreach ($name in $Required) {
        if ($keys -notcontains $name) { throw "deploy/.env 缺少 $name 或值为空。" }
    }
    return $result
}

<#
.SYNOPSIS
执行一次 docker build；UseMirror 时把基础镜像替换为国内镜像源。返回退出码与输出文本，供调用方判断是否需要换源重试。
#>
function Invoke-ImageBuild([string]$Target, [bool]$UseMirror) {
    $definition = $Definitions[$Target]
    $buildArgs = @("build", "--pull", "-f", $definition.Dockerfile, "-t", $definition.Image)
    foreach ($name in $definition.Bases.Keys) {
        $image = $definition.Bases[$name]
        if ($UseMirror) { $image = "$MirrorPrefix$image" }
        $buildArgs += @("--build-arg", "$name=$image")
    }
    if ($definition.ArgPrefix) { $buildArgs += Get-PublicBuildArgs $definition.ArgPrefix $definition.Required }
    $buildArgs += $RepoRoot

    Write-Host "`n>>> 构建 $Target（$($definition.Image)）$(if ($UseMirror) { '，使用国内镜像源' })" -ForegroundColor Cyan
    $lines = New-Object System.Collections.Generic.List[string]
    # docker 把构建进度写到 stderr；Windows PowerShell 5.1 在 Stop 模式下会把它当成异常终止脚本，
    # 这里只对本次原生命令放宽，成败以退出码判断。
    $previous = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try {
        & docker @buildArgs 2>&1 | ForEach-Object {
            $text = "$_"
            $lines.Add($text)
            Write-Host $text
        }
        $exitCode = $LASTEXITCODE
    }
    finally {
        $ErrorActionPreference = $previous
    }
    return @{ ExitCode = $exitCode; Output = ($lines -join "`n") }
}

<#
.SYNOPSIS
构建目标镜像。Docker Hub 元数据请求失败（网络或限流）且尚未使用镜像源时，自动换国内镜像源重试一次。
#>
function Build-Target([string]$Target) {
    $result = Invoke-ImageBuild $Target $Mirror.IsPresent
    if ($result.ExitCode -eq 0) { return }

    $hubFailure = $result.Output -match "(failed to resolve source metadata|failed to do request|i/o timeout|TLS handshake timeout|toomanyrequests|registry-1\.docker\.io)"
    if (-not $Mirror.IsPresent -and $hubFailure) {
        Write-Warning "Docker Hub 拉取基础镜像失败，改用国内镜像源重试。"
        $retry = Invoke-ImageBuild $Target $true
        if ($retry.ExitCode -eq 0) { return }
    }
    throw "$Target 镜像构建失败，旧包未改动。"
}

<#
.SYNOPSIS
把目标镜像导出到临时文件，成功后替换正式产物；返回产物路径。导出失败时删除临时文件并保留旧包。
#>
function Export-Target([string]$Target) {
    $definition = $Definitions[$Target]
    $previous = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try { docker image inspect $definition.Image *> $null; $inspectExit = $LASTEXITCODE }
    finally { $ErrorActionPreference = $previous }
    if ($inspectExit -ne 0) { throw "本机没有镜像 $($definition.Image)，去掉 -SkipBuild 重新构建。" }

    $output = $definition.Output
    $temporary = "$output.partial"
    try {
        Write-Host ">>> 导出 $($definition.Image) -> $output" -ForegroundColor Cyan
        $previous = $ErrorActionPreference
        $ErrorActionPreference = "Continue"
        try { docker save -o $temporary $definition.Image; $saveExit = $LASTEXITCODE }
        finally { $ErrorActionPreference = $previous }
        if ($saveExit -ne 0) { throw "$Target 镜像导出失败，旧包未改动。" }
        Move-Item -LiteralPath $temporary -Destination $output -Force
    }
    finally {
        if (Test-Path -LiteralPath $temporary) { Remove-Item -LiteralPath $temporary -Force }
    }
    return $output
}

$ErrorActionPreference = "Continue"
docker version --format "{{.Server.Version}}" *> $null
$dockerExit = $LASTEXITCODE
$ErrorActionPreference = "Stop"
if ($dockerExit -ne 0) { throw "Docker 未运行，请先启动 Docker Desktop。" }

$Targets = @($Targets | Select-Object -Unique)
Write-Host "========== FloorWalk 打包：$($Targets -join ', ') ==========" -ForegroundColor Cyan

$artifacts = @()
foreach ($target in $Targets) {
    if (-not $SkipBuild) { Build-Target $target }
    $artifacts += Export-Target $target
}

Write-Host "`n打包完成：" -ForegroundColor Green
foreach ($artifact in $artifacts) {
    $size = [math]::Round((Get-Item -LiteralPath $artifact).Length / 1MB, 1)
    Write-Host "  $artifact（$size MB）"
}
Write-Host "把 tar、deploy/docker-compose.yml、deploy/.env 上传到服务器 /home/apps/floorwalk/，步骤见 deploy/deploy.md。" -ForegroundColor Green
