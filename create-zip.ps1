$source = "C:\Users\ayman\Desktop\Attachment-Manager"
$destination = "C:\Users\ayman\Desktop\fitcoach-hostinger.zip"
if (Test-Path $destination) { Remove-Item $destination }
$excludes = @("node_modules", ".git", ".env", ".local", ".replit", "attached_assets", ".kiro", "create-zip.ps1")
Add-Type -Assembly System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::Open($destination, 'Create')
$allFiles = Get-ChildItem -Path $source -Recurse -File | Where-Object {
    $_.FullName -notmatch "\\node_modules\\" -and
    $_.FullName -notmatch "\\.git\\" -and
    $_.FullName -notmatch "\\.local\\" -and
    $_.FullName -notmatch "\\attached_assets\\" -and
    $_.FullName -notmatch "\\.kiro\\" -and
    $_.Name -ne ".env" -and
    $_.Name -ne ".replit" -and
    $_.Name -ne "create-zip.ps1"
}
foreach ($file in $allFiles) {
    $relativePath = $file.FullName.Substring($source.Length + 1).Replace("\", "/")
    $entry = $zip.CreateEntry($relativePath)
    $stream = $entry.Open()
    $fileStream = [System.IO.File]::OpenRead($file.FullName)
    $fileStream.CopyTo($stream)
    $fileStream.Close()
    $stream.Close()
}
$zip.Dispose()
$size = [math]::Round((Get-Item $destination).Length / 1MB, 2)
Write-Host "✅ تم! الملف: $destination ($size MB)"
