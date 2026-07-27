# Run this script as Administrator to allow LANtern through Windows Firewall
# Right-click -> Run with PowerShell (as Admin)

Write-Host "Setting up LANtern firewall rules..." -ForegroundColor Cyan

# Remove any old rules
Remove-NetFirewallRule -DisplayName "LANtern Server (TCP 3000)" -ErrorAction SilentlyContinue
Remove-NetFirewallRule -DisplayName "LANtern Discovery (UDP 41234)" -ErrorAction SilentlyContinue

# Add rules for ALL network profiles (Private, Public, Domain)
New-NetFirewallRule -DisplayName "LANtern Server (TCP 3000)" `
    -Direction Inbound -Action Allow -Protocol TCP -LocalPort 3000 `
    -Profile Any -Description "Allow LANtern LAN file sharing on port 3000"

New-NetFirewallRule -DisplayName "LANtern Discovery (UDP 41234)" `
    -Direction Inbound -Action Allow -Protocol UDP -LocalPort 41234 `
    -Profile Any -Description "Allow LANtern UDP discovery broadcast"

Write-Host "`nFirewall rules added successfully!" -ForegroundColor Green
Write-Host "LANtern can now accept connections from other devices on the network." -ForegroundColor Green
Read-Host "`nPress Enter to close"
