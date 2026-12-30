#!/bin/bash
# Sets up this Raspberry Pi as the picture frame. See pi/README.md.
#   build      build the game into ~/frame-build
#   install    install Chromium + nginx and the frame's files (boot is unchanged)
#   enable     start the frame automatically at boot
#   disable    go back to the normal desktop at boot
#   uninstall  disable, then remove the frame's files
#   status     show what is set up and running
# Run it as your normal user. It asks for your password when it needs sudo.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SITE="$HOME/frame-build"
CONFIG="$HOME/.config/pokemon-frame"
DATA="$HOME/.local/share/pokemon-frame"
UNITS="$HOME/.config/systemd/user"
SESSION=/usr/share/wayland-sessions/pokemon-frame.desktop
LIGHTDM=/etc/lightdm/lightdm.conf
BACKUP=/etc/lightdm/lightdm.conf.before-pokemon-frame

if [ "$(id -u)" = 0 ]; then echo "Run this as your normal user, without sudo."; exit 1; fi

build() {
    # Build next to the live copy and swap at the end, so a failed build
    # never breaks the frame.
    cd "$HERE/.."
    npm run build:frame -- --outDir "$SITE.new" --emptyOutDir
    test -f "$SITE.new/index.html"
    rm -rf "$SITE.old"
    if [ -e "$SITE" ]; then mv "$SITE" "$SITE.old"; fi
    mv "$SITE.new" "$SITE"
    rm -rf "$SITE.old"
    echo "Built into $SITE"
}

# The parts that don't need sudo.
copy_files() {
    mkdir -p "$CONFIG/labwc" "$DATA" "$UNITS"
    cp "$HERE"/session/{start-session,run-browser,choose-speaker,nginx.conf} "$CONFIG/"
    cp "$HERE"/session/labwc/* "$CONFIG/labwc/"
    chmod +x "$CONFIG"/{start-session,run-browser,choose-speaker}
    cp "$HERE"/session/*.service "$UNITS/"
    ln -sfn "$SITE" "$DATA/site"
    ln -sfn "$HOME/launcher-build" "$DATA/launcher"
    systemctl --user daemon-reload
}

install_frame() {
    # Masked first, so nginx never starts as a public web server on port 80.
    # The frame runs its own copy that only this Pi can reach.
    sudo systemctl mask nginx.service
    sudo apt-get install -y --no-install-recommends chromium nginx-light
    copy_files
    sed "s|@HOME@|$HOME|" "$HERE/session/pokemon-frame.desktop" | sudo tee "$SESSION" >/dev/null
    echo "Installed. Boot is unchanged until you run: pi/frame.sh enable"
}

enable_frame() {
    for need in "$SITE/index.html" "$CONFIG/start-session" "$SESSION" /usr/bin/chromium /usr/sbin/nginx; do
        if [ ! -e "$need" ]; then echo "Missing $need. Run build and install first."; exit 1; fi
    done
    if ! grep -q '^autologin-session=' "$LIGHTDM"; then
        echo "Automatic login is off. Turn on desktop autologin in raspi-config first."; exit 1
    fi
    if grep -q '^autologin-session=pokemon-frame$' "$LIGHTDM"; then echo "Already on."; return; fi
    sudo cp -p "$LIGHTDM" "$BACKUP"
    sudo sed -i 's/^autologin-session=.*/autologin-session=pokemon-frame/' "$LIGHTDM"
    echo "On. The frame starts at the next boot (sudo reboot)."
}

disable_frame() {
    if grep -q '^autologin-session=pokemon-frame$' "$LIGHTDM"; then
        # Put back only the line we changed.
        old=$(grep -m1 '^autologin-session=' "$BACKUP" 2>/dev/null || echo autologin-session=rpd-labwc)
        sudo sed -i "s/^autologin-session=.*/$old/" "$LIGHTDM"
    fi
    echo "Off. The normal desktop starts at the next boot (sudo reboot)."
}

uninstall_frame() {
    disable_frame
    systemctl --user stop pokemon-frame-browser.service pokemon-frame-web.service 2>/dev/null || true
    rm -f "$UNITS"/pokemon-frame-{web,browser}.service
    systemctl --user daemon-reload
    rm -rf "$CONFIG" "$DATA" "$SITE"
    sudo rm -f "$SESSION" "$BACKUP"
    echo "Removed. Chromium and nginx are still installed. To remove them too:"
    echo "  sudo apt remove chromium nginx-light && sudo apt autoremove && sudo systemctl unmask nginx"
}

status() {
    grep '^autologin-session=' "$LIGHTDM" || echo "autologin is off"
    systemctl --user --no-pager status pokemon-frame-web.service pokemon-frame-browser.service | grep -E '●|○|Active|Memory' || true
    free -m | head -2
    vcgencmd measure_temp
}

case "${1:-}" in
    build) build ;;
    copy-files) copy_files ;;   # used by install; handy after editing pi/session
    install) install_frame ;;
    enable) enable_frame ;;
    disable) disable_frame ;;
    uninstall) uninstall_frame ;;
    status) status ;;
    *) sed -n '2,10p' "${BASH_SOURCE[0]}"; exit 1 ;;
esac
