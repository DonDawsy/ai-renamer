# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Development Commands
- `npm install` or `pnpm install` - Install dependencies (uses pnpm as packageManager)
- `npx standard` - Run linting (uses Standard.js)
- `node src/index.js <path>` - Run the CLI locally

### Testing the CLI
```bash
# Test on a single file
node src/index.js /path/to/file

# Test on a directory
node src/index.js /path/to/directory

# Test with different providers
node src/index.js /path --provider=ollama --model=llava:13b
node src/index.js /path --provider=openai --api-key=KEY
```

## Architecture

### Core Processing Flow
1. **Entry Point** (`src/index.js`) - Main CLI entry, handles argument parsing via `configureYargs`
2. **Path Processing** (`src/processPath.js`) - Determines if input is file or directory, sets up configuration
3. **File Processing** (`src/processFile.js`) - Core file processing logic with specialized handlers for different file types
4. **Content Generation** (`src/getNewName.js`) - AI prompt generation and response processing

### File Type Handlers
- **Images**: Direct processing or PNG thumbnail generation for HEIC files
- **Videos**: Frame extraction using `extractFrames.js` (requires ffmpeg)
- **PDFs**: Content and metadata extraction via `readFileContent.js`
- **Affinity Files**: Thumbnail extraction via `extractAffinityThumbnail.js`
- **Other Files**: Fallback to macOS `qlmanage` thumbnail generation or text content reading

### AI Providers
Supports multiple AI providers configured via command-line flags:
- **Ollama** (default): `http://127.0.0.1:11434`
- **LM Studio**: `http://127.0.0.1:1234`
- **OpenAI**: `https://api.openai.com`

### Operating Modes
1. **Rename Mode** (default): Generates new filenames
2. **Description Mode** (`--description`): Sets Finder comments
3. **Keywords Mode** (`--keywords`): Sets Finder tags with dictionary validation
4. **Categories Mode** (`--categories`): Uses structured categorization from `config/categories.json`

### Categories System
- Configuration in `config/categories.json` with hierarchical structure
- `strictMode`: Only allows predefined categories
- `allowCustomTags`: Controls custom tag generation
- Tags are validated against English/Norwegian dictionaries and translated if needed
- Both parent and child categories are applied to files

### Key Dependencies
- **AI Communication**: `axios` for HTTP requests to AI providers
- **File Processing**: `pdf-parse`, `mammoth`, `textract` for content extraction
- **Utilities**: `change-case` for filename formatting, `uuid` for temp directories
- **Translation**: `translate` with Google Translate for keyword processing
- **Dictionary Validation**: `is-word`, `dictionary-nb` for tag validation

### macOS Integration
- Uses AppleScript for setting Finder comments
- Uses `xattr` and plist manipulation for Finder tags
- Leverages `qlmanage` for thumbnail generation of any supported file type

### Configuration Persistence
User settings are saved to `~/ai-renamer.json` to persist CLI flag values between runs.