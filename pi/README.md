# Raspberry Pi picture frame

Turns a Raspberry Pi 4 (1 GB) with a 7" 1024×600 HDMI touchscreen into the frame. It starts by itself, fills the screen and needs no internet. Music starts when ▶ is tapped, and the songs repeat forever.

## Setting it up

Run these on the Pi, from the project folder, as your normal user. Only `install` needs internet.

```bash
pi/frame.sh build      # makes ~/frame-build (about 25 seconds)
pi/frame.sh install    # installs Chromium and nginx, asks for your password
pi/frame.sh enable     # start the frame at boot
sudo reboot
```

`install` doesn't change how the Pi starts. Only `enable` does.

What `install` runs with `sudo`:

```bash
sudo systemctl mask nginx.service    # no public web server on this Pi
sudo apt-get install -y --no-install-recommends chromium nginx-light
# and it writes /usr/share/wayland-sessions/pokemon-frame.desktop
```

`enable` changes one line in `/etc/lightdm/lightdm.conf`, to `autologin-session=pokemon-frame`, and keeps a copy of the old file next to it.

## Going back

| To | Run |
|---|---|
| Start the normal desktop again | `pi/frame.sh disable`, then `sudo reboot` |
| Remove the frame's files too | `pi/frame.sh uninstall` |
| Also remove the two programs | `sudo apt remove chromium nginx-light`, `sudo apt autoremove`, `sudo systemctl unmask nginx` |
| Put the code back as it was | `git switch main` (the `before-pi-frame` tag marks the same point) |

If the screen stays black, connect over SSH and run `pi/frame.sh disable`. Wi-Fi and SSH aren't touched by any of this. By hand, set `autologin-session=rpd-labwc` in `/etc/lightdm/lightdm.conf`.

## Changing things later

- **Songs, characters, view:** edit `src/game/photoConfig.js`, run `pi/frame.sh build`, then `systemctl --user restart pokemon-frame-browser`.
- **Files in `pi/session/`:** run `pi/frame.sh copy-files`, then reboot.
- **Loudness:** `VOLUME` in `photoConfig.js`, or the speaker level in `pi/session/choose-speaker`.
- **Frame rate:** `FRAME_FPS_LIMIT` in `photoConfig.js`. It's off, because the Pi keeps up with 60.

## Checking on it

```bash
pi/frame.sh status
journalctl --user -u pokemon-frame-browser    # or: journalctl | grep pokemon-frame
```

## How it works

LightDM logs in and runs `start-session`, which opens labwc (the window manager) with only the frame in it: no desktop, panel or screen blanking. Two user services then start, and systemd restarts either one if it crashes:

- `pokemon-frame-web`: nginx, serving `~/frame-build` at `http://127.0.0.1:8080` to this Pi only.
- `pokemon-frame-browser`: Chromium, fullscreen at `/?frame`, blocked from the internet.

`choose-speaker` sends sound to the touchscreen's HDMI speakers if it has them. Otherwise the current output, such as the headphone jack, is kept.

Installed copies live in `~/.config/pokemon-frame`, `~/.config/systemd/user` and `~/.local/share/pokemon-frame`, so switching Git branches doesn't break a running frame.

## Connecting the touchscreen

Power the Pi off, connect HDMI (the port next to the USB-C power) and the screen's USB cable, which carries touch, then power on. Then check:

- The garden fills the screen, with no black edges.
- All five buttons respond where you touch them.
- Sound comes from the screen.
- With the Wi-Fi router off, it still starts and plays after a reboot.
