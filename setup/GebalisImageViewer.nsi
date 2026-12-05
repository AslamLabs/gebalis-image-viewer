Unicode true
SetCompressor /SOLID lzma
!define APPNAME "Gebalis Image Viewer"
!define APPEXE "GebalisImageViewer.exe"
!define APPVER "1.0.10"
!define PUBLISHER "Gebalis Image Viewer"
!define SRC "..\pkg\GebalisImageViewer"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\GebalisImageViewer"

!include "MUI2.nsh"
!include "x64.nsh"
!include "FileFunc.nsh"

Name "${APPNAME}"
OutFile "GebalisImageViewer-Setup.exe"
InstallDir "$PROGRAMFILES64\${APPNAME}"
InstallDirRegKey HKLM "Software\GebalisImageViewer" "InstallDir"
RequestExecutionLevel admin
ShowInstDetails nevershow
ShowUninstDetails nevershow
BrandingText "${APPNAME} ${APPVER}"

VIProductVersion "1.0.10.0"
VIAddVersionKey "ProductName" "${APPNAME}"
VIAddVersionKey "FileDescription" "${APPNAME} Setup"
VIAddVersionKey "FileVersion" "${APPVER}"
VIAddVersionKey "ProductVersion" "${APPVER}"
VIAddVersionKey "CompanyName" "${PUBLISHER}"
VIAddVersionKey "LegalCopyright" "Free to use"

!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_FUNCTION LaunchApp
!define MUI_FINISHPAGE_RUN_TEXT "$(RunText)"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Arabic"

LangString RunText ${LANG_ENGLISH} "Launch Gebalis Image Viewer"
LangString RunText ${LANG_ARABIC} "تشغيل Gebalis Image Viewer"
LangString AskData ${LANG_ENGLISH} "Also delete your saved settings?$\n$\nChoose No to keep them for a future install."
LangString AskData ${LANG_ARABIC} "تحذف كمان الإعدادات المحفوظة؟$\n$\nاختر لا لو عايز تحتفظ بيها."
LangString Need64 ${LANG_ENGLISH} "${APPNAME} needs 64-bit Windows 10 or 11."
LangString Need64 ${LANG_ARABIC} "${APPNAME} محتاج ويندوز 10 أو 11 بنسخة 64 بت."

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_OK|MB_ICONSTOP "$(Need64)"
    Abort
  ${EndIf}
  SetRegView 64
  !insertmacro MUI_LANGDLL_DISPLAY
FunctionEnd

Function un.onInit
  SetRegView 64
  !insertmacro MUI_UNGETLANGUAGE
FunctionEnd

Function LaunchApp
  ; start un-elevated so the app runs as the normal user
  Exec '"$WINDIR\explorer.exe" "$INSTDIR\${APPEXE}"'
FunctionEnd

Section "Install"
  SetRegView 64
  SetShellVarContext all
  SetOutPath "$INSTDIR"

  ; close a running copy and clear the previous version's files
  nsExec::Exec 'taskkill /F /IM ${APPEXE}'
  Sleep 400
  Delete "$INSTDIR\${APPEXE}"
  Delete "$INSTDIR\${APPEXE}.config"
  Delete "$INSTDIR\Microsoft.Web.WebView2.Core.dll"
  Delete "$INSTDIR\Microsoft.Web.WebView2.WinForms.dll"
  Delete "$INSTDIR\WebView2Loader.dll"
  RMDir /r "$INSTDIR\app"
  RMDir /r "$INSTDIR\runtimes"

  File "${SRC}/${APPEXE}"
  File "${SRC}/${APPEXE}.config"
  File "${SRC}/Microsoft.Web.WebView2.Core.dll"
  File "${SRC}/Microsoft.Web.WebView2.WinForms.dll"
  File "${SRC}/WebView2Loader.dll"
  File "icon.ico"
  File /r "${SRC}/app"
  File /r "${SRC}/runtimes"

  ; remove shortcuts and files from the older per-user "Install.bat" version, if present
  SetShellVarContext current
  Delete "$DESKTOP\Gebalis Image Viewer.lnk"
  Delete "$SMPROGRAMS\Gebalis Image Viewer.lnk"
  SetShellVarContext all

  CreateShortCut "$DESKTOP\${APPNAME}.lnk" "$INSTDIR\${APPEXE}" "" "$INSTDIR\${APPEXE}" 0
  CreateShortCut "$SMPROGRAMS\${APPNAME}.lnk" "$INSTDIR\${APPEXE}" "" "$INSTDIR\${APPEXE}" 0

  WriteUninstaller "$INSTDIR\Uninstall.exe"

  WriteRegStr HKLM "Software\GebalisImageViewer" "InstallDir" "$INSTDIR"
  WriteRegStr HKLM "${UNKEY}" "DisplayName" "${APPNAME}"
  WriteRegStr HKLM "${UNKEY}" "DisplayVersion" "${APPVER}"
  WriteRegStr HKLM "${UNKEY}" "Publisher" "${PUBLISHER}"
  WriteRegStr HKLM "${UNKEY}" "DisplayIcon" "$INSTDIR\${APPEXE}"
  WriteRegStr HKLM "${UNKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKLM "${UNKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKLM "${UNKEY}" "QuietUninstallString" '"$INSTDIR\Uninstall.exe" /S'
  WriteRegDWORD HKLM "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKLM "${UNKEY}" "NoRepair" 1

  ; ---- "Open with" list and Settings > Default apps (not forced as default) ----
  WriteRegStr HKLM "Software\Classes\GebalisImageViewer.image" "" "Image (Gebalis Image Viewer)"
  WriteRegStr HKLM "Software\Classes\GebalisImageViewer.image\DefaultIcon" "" "$INSTDIR\${APPEXE},0"
  WriteRegStr HKLM "Software\Classes\GebalisImageViewer.image\shell\open" "" "Open with Gebalis Image Viewer"
  WriteRegStr HKLM "Software\Classes\GebalisImageViewer.image\shell\open\command" "" '"$INSTDIR\${APPEXE}" "%1"'
  WriteRegStr HKLM "Software\Classes\Applications\${APPEXE}" "FriendlyAppName" "${APPNAME}"
  WriteRegStr HKLM "Software\Classes\Applications\${APPEXE}\shell\open\command" "" '"$INSTDIR\${APPEXE}" "%1"'
  WriteRegStr HKLM "Software\GebalisImageViewer\Capabilities" "ApplicationName" "${APPNAME}"
  WriteRegStr HKLM "Software\GebalisImageViewer\Capabilities" "ApplicationDescription" "Journal-style image viewer"
  WriteRegStr HKLM "Software\RegisteredApplications" "GebalisImageViewer" "Software\GebalisImageViewer\Capabilities"
  WriteRegStr HKLM "Software\Classes\Applications\${APPEXE}\SupportedTypes" ".jpg" ""
  WriteRegStr HKLM "Software\Classes\.jpg\OpenWithProgids" "GebalisImageViewer.image" ""
  WriteRegStr HKLM "Software\GebalisImageViewer\Capabilities\FileAssociations" ".jpg" "GebalisImageViewer.image"
  WriteRegStr HKLM "Software\Classes\Applications\${APPEXE}\SupportedTypes" ".jpeg" ""
  WriteRegStr HKLM "Software\Classes\.jpeg\OpenWithProgids" "GebalisImageViewer.image" ""
  WriteRegStr HKLM "Software\GebalisImageViewer\Capabilities\FileAssociations" ".jpeg" "GebalisImageViewer.image"
  WriteRegStr HKLM "Software\Classes\Applications\${APPEXE}\SupportedTypes" ".jpe" ""
  WriteRegStr HKLM "Software\Classes\.jpe\OpenWithProgids" "GebalisImageViewer.image" ""
  WriteRegStr HKLM "Software\GebalisImageViewer\Capabilities\FileAssociations" ".jpe" "GebalisImageViewer.image"
  WriteRegStr HKLM "Software\Classes\Applications\${APPEXE}\SupportedTypes" ".jfif" ""
  WriteRegStr HKLM "Software\Classes\.jfif\OpenWithProgids" "GebalisImageViewer.image" ""
  WriteRegStr HKLM "Software\GebalisImageViewer\Capabilities\FileAssociations" ".jfif" "GebalisImageViewer.image"
  WriteRegStr HKLM "Software\Classes\Applications\${APPEXE}\SupportedTypes" ".png" ""
  WriteRegStr HKLM "Software\Classes\.png\OpenWithProgids" "GebalisImageViewer.image" ""
  WriteRegStr HKLM "Software\GebalisImageViewer\Capabilities\FileAssociations" ".png" "GebalisImageViewer.image"
  WriteRegStr HKLM "Software\Classes\Applications\${APPEXE}\SupportedTypes" ".apng" ""
  WriteRegStr HKLM "Software\Classes\.apng\OpenWithProgids" "GebalisImageViewer.image" ""
  WriteRegStr HKLM "Software\GebalisImageViewer\Capabilities\FileAssociations" ".apng" "GebalisImageViewer.image"
  WriteRegStr HKLM "Software\Classes\Applications\${APPEXE}\SupportedTypes" ".gif" ""
  WriteRegStr HKLM "Software\Classes\.gif\OpenWithProgids" "GebalisImageViewer.image" ""
  WriteRegStr HKLM "Software\GebalisImageViewer\Capabilities\FileAssociations" ".gif" "GebalisImageViewer.image"
  WriteRegStr HKLM "Software\Classes\Applications\${APPEXE}\SupportedTypes" ".webp" ""
  WriteRegStr HKLM "Software\Classes\.webp\OpenWithProgids" "GebalisImageViewer.image" ""
  WriteRegStr HKLM "Software\GebalisImageViewer\Capabilities\FileAssociations" ".webp" "GebalisImageViewer.image"
  WriteRegStr HKLM "Software\Classes\Applications\${APPEXE}\SupportedTypes" ".bmp" ""
  WriteRegStr HKLM "Software\Classes\.bmp\OpenWithProgids" "GebalisImageViewer.image" ""
  WriteRegStr HKLM "Software\GebalisImageViewer\Capabilities\FileAssociations" ".bmp" "GebalisImageViewer.image"
  WriteRegStr HKLM "Software\Classes\Applications\${APPEXE}\SupportedTypes" ".dib" ""
  WriteRegStr HKLM "Software\Classes\.dib\OpenWithProgids" "GebalisImageViewer.image" ""
  WriteRegStr HKLM "Software\GebalisImageViewer\Capabilities\FileAssociations" ".dib" "GebalisImageViewer.image"
  WriteRegStr HKLM "Software\Classes\Applications\${APPEXE}\SupportedTypes" ".tif" ""
  WriteRegStr HKLM "Software\Classes\.tif\OpenWithProgids" "GebalisImageViewer.image" ""
  WriteRegStr HKLM "Software\GebalisImageViewer\Capabilities\FileAssociations" ".tif" "GebalisImageViewer.image"
  WriteRegStr HKLM "Software\Classes\Applications\${APPEXE}\SupportedTypes" ".tiff" ""
  WriteRegStr HKLM "Software\Classes\.tiff\OpenWithProgids" "GebalisImageViewer.image" ""
  WriteRegStr HKLM "Software\GebalisImageViewer\Capabilities\FileAssociations" ".tiff" "GebalisImageViewer.image"
  WriteRegStr HKLM "Software\Classes\Applications\${APPEXE}\SupportedTypes" ".heic" ""
  WriteRegStr HKLM "Software\Classes\.heic\OpenWithProgids" "GebalisImageViewer.image" ""
  WriteRegStr HKLM "Software\GebalisImageViewer\Capabilities\FileAssociations" ".heic" "GebalisImageViewer.image"
  WriteRegStr HKLM "Software\Classes\Applications\${APPEXE}\SupportedTypes" ".heif" ""
  WriteRegStr HKLM "Software\Classes\.heif\OpenWithProgids" "GebalisImageViewer.image" ""
  WriteRegStr HKLM "Software\GebalisImageViewer\Capabilities\FileAssociations" ".heif" "GebalisImageViewer.image"
  WriteRegStr HKLM "Software\Classes\Applications\${APPEXE}\SupportedTypes" ".hif" ""
  WriteRegStr HKLM "Software\Classes\.hif\OpenWithProgids" "GebalisImageViewer.image" ""
  WriteRegStr HKLM "Software\GebalisImageViewer\Capabilities\FileAssociations" ".hif" "GebalisImageViewer.image"
  WriteRegStr HKLM "Software\Classes\Applications\${APPEXE}\SupportedTypes" ".avif" ""
  WriteRegStr HKLM "Software\Classes\.avif\OpenWithProgids" "GebalisImageViewer.image" ""
  WriteRegStr HKLM "Software\GebalisImageViewer\Capabilities\FileAssociations" ".avif" "GebalisImageViewer.image"
  WriteRegStr HKLM "Software\Classes\Applications\${APPEXE}\SupportedTypes" ".ico" ""
  WriteRegStr HKLM "Software\Classes\.ico\OpenWithProgids" "GebalisImageViewer.image" ""
  WriteRegStr HKLM "Software\GebalisImageViewer\Capabilities\FileAssociations" ".ico" "GebalisImageViewer.image"
  WriteRegStr HKLM "Software\Classes\Applications\${APPEXE}\SupportedTypes" ".jxl" ""
  WriteRegStr HKLM "Software\Classes\.jxl\OpenWithProgids" "GebalisImageViewer.image" ""
  WriteRegStr HKLM "Software\GebalisImageViewer\Capabilities\FileAssociations" ".jxl" "GebalisImageViewer.image"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  IntFmt $0 "0x%08X" $0
  WriteRegDWORD HKLM "${UNKEY}" "EstimatedSize" $0
SectionEnd

Section "Uninstall"
  SetRegView 64
  SetShellVarContext all
  nsExec::Exec 'taskkill /F /IM ${APPEXE}'
  Sleep 400
  Delete "$DESKTOP\${APPNAME}.lnk"
  Delete "$SMPROGRAMS\${APPNAME}.lnk"
  Delete "$INSTDIR\${APPEXE}"
  Delete "$INSTDIR\${APPEXE}.config"
  Delete "$INSTDIR\Microsoft.Web.WebView2.Core.dll"
  Delete "$INSTDIR\Microsoft.Web.WebView2.WinForms.dll"
  Delete "$INSTDIR\WebView2Loader.dll"
  Delete "$INSTDIR\icon.ico"
  RMDir /r "$INSTDIR\app"
  RMDir /r "$INSTDIR\runtimes"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKLM "${UNKEY}"
  DeleteRegKey HKLM "Software\Classes\GebalisImageViewer.image"
  DeleteRegValue HKLM "Software\Classes\.jpg\OpenWithProgids" "GebalisImageViewer.image"
  DeleteRegValue HKLM "Software\Classes\.jpeg\OpenWithProgids" "GebalisImageViewer.image"
  DeleteRegValue HKLM "Software\Classes\.jpe\OpenWithProgids" "GebalisImageViewer.image"
  DeleteRegValue HKLM "Software\Classes\.jfif\OpenWithProgids" "GebalisImageViewer.image"
  DeleteRegValue HKLM "Software\Classes\.png\OpenWithProgids" "GebalisImageViewer.image"
  DeleteRegValue HKLM "Software\Classes\.apng\OpenWithProgids" "GebalisImageViewer.image"
  DeleteRegValue HKLM "Software\Classes\.gif\OpenWithProgids" "GebalisImageViewer.image"
  DeleteRegValue HKLM "Software\Classes\.webp\OpenWithProgids" "GebalisImageViewer.image"
  DeleteRegValue HKLM "Software\Classes\.bmp\OpenWithProgids" "GebalisImageViewer.image"
  DeleteRegValue HKLM "Software\Classes\.dib\OpenWithProgids" "GebalisImageViewer.image"
  DeleteRegValue HKLM "Software\Classes\.tif\OpenWithProgids" "GebalisImageViewer.image"
  DeleteRegValue HKLM "Software\Classes\.tiff\OpenWithProgids" "GebalisImageViewer.image"
  DeleteRegValue HKLM "Software\Classes\.heic\OpenWithProgids" "GebalisImageViewer.image"
  DeleteRegValue HKLM "Software\Classes\.heif\OpenWithProgids" "GebalisImageViewer.image"
  DeleteRegValue HKLM "Software\Classes\.hif\OpenWithProgids" "GebalisImageViewer.image"
  DeleteRegValue HKLM "Software\Classes\.avif\OpenWithProgids" "GebalisImageViewer.image"
  DeleteRegValue HKLM "Software\Classes\.ico\OpenWithProgids" "GebalisImageViewer.image"
  DeleteRegValue HKLM "Software\Classes\.jxl\OpenWithProgids" "GebalisImageViewer.image"
  DeleteRegKey HKLM "Software\Classes\Applications\${APPEXE}"
  DeleteRegValue HKLM "Software\RegisteredApplications" "GebalisImageViewer"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
  DeleteRegKey HKLM "Software\GebalisImageViewer"
  IfSilent +3
  MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "$(AskData)" IDNO +2
  RMDir /r "$LOCALAPPDATA\GebalisImageViewer"
SectionEnd
