# Moving Day

**Turn the mess on your PC into a house.** A free Windows app that tidies your drives in four steps, and takes your Claude Code chats along when a project moves.

[![A PC before and after Moving Day](docs/share.png)](https://majidh4444.github.io/moving-day/)

### [Download for Windows](https://github.com/Majidh4444/moving-day/releases/latest/download/MovingDay-Setup.exe) · [Try it on a made-up PC](https://majidh4444.github.io/moving-day/#try) · [Tell me how it went](https://majidh4444.github.io/moving-day/feedback.html)

2.3 MB, Windows 10 and 11, no account, no administrator rights.

## What it does

1. **Move.** Every folder is a box. Photos, projects, papers and the rest get a room of their own.
2. **Name.** `proj_final2` becomes "Expense tracker". You can change every name first.
3. **Clean.** Old project parts, double photos and empty folders go into a bin.
4. **Home.** You switch on the lights and see what you did.

## What it will never do

- **Move anything before you press the button.** You see the plan first.
- **Delete anything before you empty the bin.** Until then, everything can be put back.
- **Go online.** The app cannot see the internet, and nobody can see your folders. [Privacy](https://majidh4444.github.io/moving-day/privacy.html)

## Edge and Windows will warn you

Moving Day is new and not signed yet, so they do not know it. In Edge, choose **Keep**, then **Show more** and **Keep anyway**. When you open the file, choose **More info**, then **Run anyway**. On a PC with Smart App Control switched on, Windows does not let it start at all.

To check that you have the real file, compare its SHA-256 with this one (version 1.3.0):

```
cd7ce27a9d0fd636eb8abaa7963fd1c9f9e4eb082552820544b02f19b926a747
```

In PowerShell: `Get-FileHash .\MovingDay-Setup.exe`

## Tell me what to make better

This is an early version, and I want to know how it goes on your PC. [Three questions](https://majidh4444.github.io/moving-day/feedback.html), or [open an issue](https://github.com/Majidh4444/moving-day/issues/new/choose). Everybody can read issues, so leave out names of private folders.

This repository has the website, the installer and the issues. The source code is not here.
