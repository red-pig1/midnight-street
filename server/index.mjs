import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/pngjs/lib/chunkstream.js
var require_chunkstream = __commonJS({
  "node_modules/pngjs/lib/chunkstream.js"(exports, module) {
    "use strict";
    var util = __require("util");
    var Stream = __require("stream");
    var ChunkStream = module.exports = function() {
      Stream.call(this);
      this._buffers = [];
      this._buffered = 0;
      this._reads = [];
      this._paused = false;
      this._encoding = "utf8";
      this.writable = true;
    };
    util.inherits(ChunkStream, Stream);
    ChunkStream.prototype.read = function(length, callback) {
      this._reads.push({
        length: Math.abs(length),
        // if length < 0 then at most this length
        allowLess: length < 0,
        func: callback
      });
      process.nextTick(
        function() {
          this._process();
          if (this._paused && this._reads && this._reads.length > 0) {
            this._paused = false;
            this.emit("drain");
          }
        }.bind(this)
      );
    };
    ChunkStream.prototype.write = function(data, encoding) {
      if (!this.writable) {
        this.emit("error", new Error("Stream not writable"));
        return false;
      }
      let dataBuffer;
      if (Buffer.isBuffer(data)) {
        dataBuffer = data;
      } else {
        dataBuffer = Buffer.from(data, encoding || this._encoding);
      }
      this._buffers.push(dataBuffer);
      this._buffered += dataBuffer.length;
      this._process();
      if (this._reads && this._reads.length === 0) {
        this._paused = true;
      }
      return this.writable && !this._paused;
    };
    ChunkStream.prototype.end = function(data, encoding) {
      if (data) {
        this.write(data, encoding);
      }
      this.writable = false;
      if (!this._buffers) {
        return;
      }
      if (this._buffers.length === 0) {
        this._end();
      } else {
        this._buffers.push(null);
        this._process();
      }
    };
    ChunkStream.prototype.destroySoon = ChunkStream.prototype.end;
    ChunkStream.prototype._end = function() {
      if (this._reads.length > 0) {
        this.emit("error", new Error("Unexpected end of input"));
      }
      this.destroy();
    };
    ChunkStream.prototype.destroy = function() {
      if (!this._buffers) {
        return;
      }
      this.writable = false;
      this._reads = null;
      this._buffers = null;
      this.emit("close");
    };
    ChunkStream.prototype._processReadAllowingLess = function(read) {
      this._reads.shift();
      let smallerBuf = this._buffers[0];
      if (smallerBuf.length > read.length) {
        this._buffered -= read.length;
        this._buffers[0] = smallerBuf.slice(read.length);
        read.func.call(this, smallerBuf.slice(0, read.length));
      } else {
        this._buffered -= smallerBuf.length;
        this._buffers.shift();
        read.func.call(this, smallerBuf);
      }
    };
    ChunkStream.prototype._processRead = function(read) {
      this._reads.shift();
      let pos = 0;
      let count = 0;
      let data = Buffer.alloc(read.length);
      while (pos < read.length) {
        let buf = this._buffers[count++];
        let len = Math.min(buf.length, read.length - pos);
        buf.copy(data, pos, 0, len);
        pos += len;
        if (len !== buf.length) {
          this._buffers[--count] = buf.slice(len);
        }
      }
      if (count > 0) {
        this._buffers.splice(0, count);
      }
      this._buffered -= read.length;
      read.func.call(this, data);
    };
    ChunkStream.prototype._process = function() {
      try {
        while (this._buffered > 0 && this._reads && this._reads.length > 0) {
          let read = this._reads[0];
          if (read.allowLess) {
            this._processReadAllowingLess(read);
          } else if (this._buffered >= read.length) {
            this._processRead(read);
          } else {
            break;
          }
        }
        if (this._buffers && !this.writable) {
          this._end();
        }
      } catch (ex) {
        this.emit("error", ex);
      }
    };
  }
});

// node_modules/pngjs/lib/interlace.js
var require_interlace = __commonJS({
  "node_modules/pngjs/lib/interlace.js"(exports) {
    "use strict";
    var imagePasses = [
      {
        // pass 1 - 1px
        x: [0],
        y: [0]
      },
      {
        // pass 2 - 1px
        x: [4],
        y: [0]
      },
      {
        // pass 3 - 2px
        x: [0, 4],
        y: [4]
      },
      {
        // pass 4 - 4px
        x: [2, 6],
        y: [0, 4]
      },
      {
        // pass 5 - 8px
        x: [0, 2, 4, 6],
        y: [2, 6]
      },
      {
        // pass 6 - 16px
        x: [1, 3, 5, 7],
        y: [0, 2, 4, 6]
      },
      {
        // pass 7 - 32px
        x: [0, 1, 2, 3, 4, 5, 6, 7],
        y: [1, 3, 5, 7]
      }
    ];
    exports.getImagePasses = function(width, height) {
      let images = [];
      let xLeftOver = width % 8;
      let yLeftOver = height % 8;
      let xRepeats = (width - xLeftOver) / 8;
      let yRepeats = (height - yLeftOver) / 8;
      for (let i = 0; i < imagePasses.length; i++) {
        let pass = imagePasses[i];
        let passWidth = xRepeats * pass.x.length;
        let passHeight = yRepeats * pass.y.length;
        for (let j = 0; j < pass.x.length; j++) {
          if (pass.x[j] < xLeftOver) {
            passWidth++;
          } else {
            break;
          }
        }
        for (let j = 0; j < pass.y.length; j++) {
          if (pass.y[j] < yLeftOver) {
            passHeight++;
          } else {
            break;
          }
        }
        if (passWidth > 0 && passHeight > 0) {
          images.push({ width: passWidth, height: passHeight, index: i });
        }
      }
      return images;
    };
    exports.getInterlaceIterator = function(width) {
      return function(x, y, pass) {
        let outerXLeftOver = x % imagePasses[pass].x.length;
        let outerX = (x - outerXLeftOver) / imagePasses[pass].x.length * 8 + imagePasses[pass].x[outerXLeftOver];
        let outerYLeftOver = y % imagePasses[pass].y.length;
        let outerY = (y - outerYLeftOver) / imagePasses[pass].y.length * 8 + imagePasses[pass].y[outerYLeftOver];
        return outerX * 4 + outerY * width * 4;
      };
    };
  }
});

// node_modules/pngjs/lib/paeth-predictor.js
var require_paeth_predictor = __commonJS({
  "node_modules/pngjs/lib/paeth-predictor.js"(exports, module) {
    "use strict";
    module.exports = function paethPredictor(left, above, upLeft) {
      let paeth = left + above - upLeft;
      let pLeft = Math.abs(paeth - left);
      let pAbove = Math.abs(paeth - above);
      let pUpLeft = Math.abs(paeth - upLeft);
      if (pLeft <= pAbove && pLeft <= pUpLeft) {
        return left;
      }
      if (pAbove <= pUpLeft) {
        return above;
      }
      return upLeft;
    };
  }
});

// node_modules/pngjs/lib/filter-parse.js
var require_filter_parse = __commonJS({
  "node_modules/pngjs/lib/filter-parse.js"(exports, module) {
    "use strict";
    var interlaceUtils = require_interlace();
    var paethPredictor = require_paeth_predictor();
    function getByteWidth(width, bpp, depth) {
      let byteWidth = width * bpp;
      if (depth !== 8) {
        byteWidth = Math.ceil(byteWidth / (8 / depth));
      }
      return byteWidth;
    }
    var Filter = module.exports = function(bitmapInfo, dependencies) {
      let width = bitmapInfo.width;
      let height = bitmapInfo.height;
      let interlace = bitmapInfo.interlace;
      let bpp = bitmapInfo.bpp;
      let depth = bitmapInfo.depth;
      this.read = dependencies.read;
      this.write = dependencies.write;
      this.complete = dependencies.complete;
      this._imageIndex = 0;
      this._images = [];
      if (interlace) {
        let passes = interlaceUtils.getImagePasses(width, height);
        for (let i = 0; i < passes.length; i++) {
          this._images.push({
            byteWidth: getByteWidth(passes[i].width, bpp, depth),
            height: passes[i].height,
            lineIndex: 0
          });
        }
      } else {
        this._images.push({
          byteWidth: getByteWidth(width, bpp, depth),
          height,
          lineIndex: 0
        });
      }
      if (depth === 8) {
        this._xComparison = bpp;
      } else if (depth === 16) {
        this._xComparison = bpp * 2;
      } else {
        this._xComparison = 1;
      }
    };
    Filter.prototype.start = function() {
      this.read(
        this._images[this._imageIndex].byteWidth + 1,
        this._reverseFilterLine.bind(this)
      );
    };
    Filter.prototype._unFilterType1 = function(rawData, unfilteredLine, byteWidth) {
      let xComparison = this._xComparison;
      let xBiggerThan = xComparison - 1;
      for (let x = 0; x < byteWidth; x++) {
        let rawByte = rawData[1 + x];
        let f1Left = x > xBiggerThan ? unfilteredLine[x - xComparison] : 0;
        unfilteredLine[x] = rawByte + f1Left;
      }
    };
    Filter.prototype._unFilterType2 = function(rawData, unfilteredLine, byteWidth) {
      let lastLine = this._lastLine;
      for (let x = 0; x < byteWidth; x++) {
        let rawByte = rawData[1 + x];
        let f2Up = lastLine ? lastLine[x] : 0;
        unfilteredLine[x] = rawByte + f2Up;
      }
    };
    Filter.prototype._unFilterType3 = function(rawData, unfilteredLine, byteWidth) {
      let xComparison = this._xComparison;
      let xBiggerThan = xComparison - 1;
      let lastLine = this._lastLine;
      for (let x = 0; x < byteWidth; x++) {
        let rawByte = rawData[1 + x];
        let f3Up = lastLine ? lastLine[x] : 0;
        let f3Left = x > xBiggerThan ? unfilteredLine[x - xComparison] : 0;
        let f3Add = Math.floor((f3Left + f3Up) / 2);
        unfilteredLine[x] = rawByte + f3Add;
      }
    };
    Filter.prototype._unFilterType4 = function(rawData, unfilteredLine, byteWidth) {
      let xComparison = this._xComparison;
      let xBiggerThan = xComparison - 1;
      let lastLine = this._lastLine;
      for (let x = 0; x < byteWidth; x++) {
        let rawByte = rawData[1 + x];
        let f4Up = lastLine ? lastLine[x] : 0;
        let f4Left = x > xBiggerThan ? unfilteredLine[x - xComparison] : 0;
        let f4UpLeft = x > xBiggerThan && lastLine ? lastLine[x - xComparison] : 0;
        let f4Add = paethPredictor(f4Left, f4Up, f4UpLeft);
        unfilteredLine[x] = rawByte + f4Add;
      }
    };
    Filter.prototype._reverseFilterLine = function(rawData) {
      let filter = rawData[0];
      let unfilteredLine;
      let currentImage = this._images[this._imageIndex];
      let byteWidth = currentImage.byteWidth;
      if (filter === 0) {
        unfilteredLine = rawData.slice(1, byteWidth + 1);
      } else {
        unfilteredLine = Buffer.alloc(byteWidth);
        switch (filter) {
          case 1:
            this._unFilterType1(rawData, unfilteredLine, byteWidth);
            break;
          case 2:
            this._unFilterType2(rawData, unfilteredLine, byteWidth);
            break;
          case 3:
            this._unFilterType3(rawData, unfilteredLine, byteWidth);
            break;
          case 4:
            this._unFilterType4(rawData, unfilteredLine, byteWidth);
            break;
          default:
            throw new Error("Unrecognised filter type - " + filter);
        }
      }
      this.write(unfilteredLine);
      currentImage.lineIndex++;
      if (currentImage.lineIndex >= currentImage.height) {
        this._lastLine = null;
        this._imageIndex++;
        currentImage = this._images[this._imageIndex];
      } else {
        this._lastLine = unfilteredLine;
      }
      if (currentImage) {
        this.read(currentImage.byteWidth + 1, this._reverseFilterLine.bind(this));
      } else {
        this._lastLine = null;
        this.complete();
      }
    };
  }
});

// node_modules/pngjs/lib/filter-parse-async.js
var require_filter_parse_async = __commonJS({
  "node_modules/pngjs/lib/filter-parse-async.js"(exports, module) {
    "use strict";
    var util = __require("util");
    var ChunkStream = require_chunkstream();
    var Filter = require_filter_parse();
    var FilterAsync = module.exports = function(bitmapInfo) {
      ChunkStream.call(this);
      let buffers = [];
      let that = this;
      this._filter = new Filter(bitmapInfo, {
        read: this.read.bind(this),
        write: function(buffer) {
          buffers.push(buffer);
        },
        complete: function() {
          that.emit("complete", Buffer.concat(buffers));
        }
      });
      this._filter.start();
    };
    util.inherits(FilterAsync, ChunkStream);
  }
});

// node_modules/pngjs/lib/constants.js
var require_constants = __commonJS({
  "node_modules/pngjs/lib/constants.js"(exports, module) {
    "use strict";
    module.exports = {
      PNG_SIGNATURE: [137, 80, 78, 71, 13, 10, 26, 10],
      TYPE_IHDR: 1229472850,
      TYPE_IEND: 1229278788,
      TYPE_IDAT: 1229209940,
      TYPE_PLTE: 1347179589,
      TYPE_tRNS: 1951551059,
      // eslint-disable-line camelcase
      TYPE_gAMA: 1732332865,
      // eslint-disable-line camelcase
      // color-type bits
      COLORTYPE_GRAYSCALE: 0,
      COLORTYPE_PALETTE: 1,
      COLORTYPE_COLOR: 2,
      COLORTYPE_ALPHA: 4,
      // e.g. grayscale and alpha
      // color-type combinations
      COLORTYPE_PALETTE_COLOR: 3,
      COLORTYPE_COLOR_ALPHA: 6,
      COLORTYPE_TO_BPP_MAP: {
        0: 1,
        2: 3,
        3: 1,
        4: 2,
        6: 4
      },
      GAMMA_DIVISION: 1e5
    };
  }
});

// node_modules/pngjs/lib/crc.js
var require_crc = __commonJS({
  "node_modules/pngjs/lib/crc.js"(exports, module) {
    "use strict";
    var crcTable = [];
    (function() {
      for (let i = 0; i < 256; i++) {
        let currentCrc = i;
        for (let j = 0; j < 8; j++) {
          if (currentCrc & 1) {
            currentCrc = 3988292384 ^ currentCrc >>> 1;
          } else {
            currentCrc = currentCrc >>> 1;
          }
        }
        crcTable[i] = currentCrc;
      }
    })();
    var CrcCalculator = module.exports = function() {
      this._crc = -1;
    };
    CrcCalculator.prototype.write = function(data) {
      for (let i = 0; i < data.length; i++) {
        this._crc = crcTable[(this._crc ^ data[i]) & 255] ^ this._crc >>> 8;
      }
      return true;
    };
    CrcCalculator.prototype.crc32 = function() {
      return this._crc ^ -1;
    };
    CrcCalculator.crc32 = function(buf) {
      let crc = -1;
      for (let i = 0; i < buf.length; i++) {
        crc = crcTable[(crc ^ buf[i]) & 255] ^ crc >>> 8;
      }
      return crc ^ -1;
    };
  }
});

// node_modules/pngjs/lib/parser.js
var require_parser = __commonJS({
  "node_modules/pngjs/lib/parser.js"(exports, module) {
    "use strict";
    var constants = require_constants();
    var CrcCalculator = require_crc();
    var Parser = module.exports = function(options, dependencies) {
      this._options = options;
      options.checkCRC = options.checkCRC !== false;
      this._hasIHDR = false;
      this._hasIEND = false;
      this._emittedHeadersFinished = false;
      this._palette = [];
      this._colorType = 0;
      this._chunks = {};
      this._chunks[constants.TYPE_IHDR] = this._handleIHDR.bind(this);
      this._chunks[constants.TYPE_IEND] = this._handleIEND.bind(this);
      this._chunks[constants.TYPE_IDAT] = this._handleIDAT.bind(this);
      this._chunks[constants.TYPE_PLTE] = this._handlePLTE.bind(this);
      this._chunks[constants.TYPE_tRNS] = this._handleTRNS.bind(this);
      this._chunks[constants.TYPE_gAMA] = this._handleGAMA.bind(this);
      this.read = dependencies.read;
      this.error = dependencies.error;
      this.metadata = dependencies.metadata;
      this.gamma = dependencies.gamma;
      this.transColor = dependencies.transColor;
      this.palette = dependencies.palette;
      this.parsed = dependencies.parsed;
      this.inflateData = dependencies.inflateData;
      this.finished = dependencies.finished;
      this.simpleTransparency = dependencies.simpleTransparency;
      this.headersFinished = dependencies.headersFinished || function() {
      };
    };
    Parser.prototype.start = function() {
      this.read(constants.PNG_SIGNATURE.length, this._parseSignature.bind(this));
    };
    Parser.prototype._parseSignature = function(data) {
      let signature = constants.PNG_SIGNATURE;
      for (let i = 0; i < signature.length; i++) {
        if (data[i] !== signature[i]) {
          this.error(new Error("Invalid file signature"));
          return;
        }
      }
      this.read(8, this._parseChunkBegin.bind(this));
    };
    Parser.prototype._parseChunkBegin = function(data) {
      let length = data.readUInt32BE(0);
      let type = data.readUInt32BE(4);
      let name = "";
      for (let i = 4; i < 8; i++) {
        name += String.fromCharCode(data[i]);
      }
      let ancillary = Boolean(data[4] & 32);
      if (!this._hasIHDR && type !== constants.TYPE_IHDR) {
        this.error(new Error("Expected IHDR on beggining"));
        return;
      }
      this._crc = new CrcCalculator();
      this._crc.write(Buffer.from(name));
      if (this._chunks[type]) {
        return this._chunks[type](length);
      }
      if (!ancillary) {
        this.error(new Error("Unsupported critical chunk type " + name));
        return;
      }
      this.read(length + 4, this._skipChunk.bind(this));
    };
    Parser.prototype._skipChunk = function() {
      this.read(8, this._parseChunkBegin.bind(this));
    };
    Parser.prototype._handleChunkEnd = function() {
      this.read(4, this._parseChunkEnd.bind(this));
    };
    Parser.prototype._parseChunkEnd = function(data) {
      let fileCrc = data.readInt32BE(0);
      let calcCrc = this._crc.crc32();
      if (this._options.checkCRC && calcCrc !== fileCrc) {
        this.error(new Error("Crc error - " + fileCrc + " - " + calcCrc));
        return;
      }
      if (!this._hasIEND) {
        this.read(8, this._parseChunkBegin.bind(this));
      }
    };
    Parser.prototype._handleIHDR = function(length) {
      this.read(length, this._parseIHDR.bind(this));
    };
    Parser.prototype._parseIHDR = function(data) {
      this._crc.write(data);
      let width = data.readUInt32BE(0);
      let height = data.readUInt32BE(4);
      let depth = data[8];
      let colorType = data[9];
      let compr = data[10];
      let filter = data[11];
      let interlace = data[12];
      if (depth !== 8 && depth !== 4 && depth !== 2 && depth !== 1 && depth !== 16) {
        this.error(new Error("Unsupported bit depth " + depth));
        return;
      }
      if (!(colorType in constants.COLORTYPE_TO_BPP_MAP)) {
        this.error(new Error("Unsupported color type"));
        return;
      }
      if (compr !== 0) {
        this.error(new Error("Unsupported compression method"));
        return;
      }
      if (filter !== 0) {
        this.error(new Error("Unsupported filter method"));
        return;
      }
      if (interlace !== 0 && interlace !== 1) {
        this.error(new Error("Unsupported interlace method"));
        return;
      }
      this._colorType = colorType;
      let bpp = constants.COLORTYPE_TO_BPP_MAP[this._colorType];
      this._hasIHDR = true;
      this.metadata({
        width,
        height,
        depth,
        interlace: Boolean(interlace),
        palette: Boolean(colorType & constants.COLORTYPE_PALETTE),
        color: Boolean(colorType & constants.COLORTYPE_COLOR),
        alpha: Boolean(colorType & constants.COLORTYPE_ALPHA),
        bpp,
        colorType
      });
      this._handleChunkEnd();
    };
    Parser.prototype._handlePLTE = function(length) {
      this.read(length, this._parsePLTE.bind(this));
    };
    Parser.prototype._parsePLTE = function(data) {
      this._crc.write(data);
      let entries = Math.floor(data.length / 3);
      for (let i = 0; i < entries; i++) {
        this._palette.push([data[i * 3], data[i * 3 + 1], data[i * 3 + 2], 255]);
      }
      this.palette(this._palette);
      this._handleChunkEnd();
    };
    Parser.prototype._handleTRNS = function(length) {
      this.simpleTransparency();
      this.read(length, this._parseTRNS.bind(this));
    };
    Parser.prototype._parseTRNS = function(data) {
      this._crc.write(data);
      if (this._colorType === constants.COLORTYPE_PALETTE_COLOR) {
        if (this._palette.length === 0) {
          this.error(new Error("Transparency chunk must be after palette"));
          return;
        }
        if (data.length > this._palette.length) {
          this.error(new Error("More transparent colors than palette size"));
          return;
        }
        for (let i = 0; i < data.length; i++) {
          this._palette[i][3] = data[i];
        }
        this.palette(this._palette);
      }
      if (this._colorType === constants.COLORTYPE_GRAYSCALE) {
        this.transColor([data.readUInt16BE(0)]);
      }
      if (this._colorType === constants.COLORTYPE_COLOR) {
        this.transColor([
          data.readUInt16BE(0),
          data.readUInt16BE(2),
          data.readUInt16BE(4)
        ]);
      }
      this._handleChunkEnd();
    };
    Parser.prototype._handleGAMA = function(length) {
      this.read(length, this._parseGAMA.bind(this));
    };
    Parser.prototype._parseGAMA = function(data) {
      this._crc.write(data);
      this.gamma(data.readUInt32BE(0) / constants.GAMMA_DIVISION);
      this._handleChunkEnd();
    };
    Parser.prototype._handleIDAT = function(length) {
      if (!this._emittedHeadersFinished) {
        this._emittedHeadersFinished = true;
        this.headersFinished();
      }
      this.read(-length, this._parseIDAT.bind(this, length));
    };
    Parser.prototype._parseIDAT = function(length, data) {
      this._crc.write(data);
      if (this._colorType === constants.COLORTYPE_PALETTE_COLOR && this._palette.length === 0) {
        throw new Error("Expected palette not found");
      }
      this.inflateData(data);
      let leftOverLength = length - data.length;
      if (leftOverLength > 0) {
        this._handleIDAT(leftOverLength);
      } else {
        this._handleChunkEnd();
      }
    };
    Parser.prototype._handleIEND = function(length) {
      this.read(length, this._parseIEND.bind(this));
    };
    Parser.prototype._parseIEND = function(data) {
      this._crc.write(data);
      this._hasIEND = true;
      this._handleChunkEnd();
      if (this.finished) {
        this.finished();
      }
    };
  }
});

// node_modules/pngjs/lib/bitmapper.js
var require_bitmapper = __commonJS({
  "node_modules/pngjs/lib/bitmapper.js"(exports) {
    "use strict";
    var interlaceUtils = require_interlace();
    var pixelBppMapper = [
      // 0 - dummy entry
      function() {
      },
      // 1 - L
      // 0: 0, 1: 0, 2: 0, 3: 0xff
      function(pxData, data, pxPos, rawPos) {
        if (rawPos === data.length) {
          throw new Error("Ran out of data");
        }
        let pixel = data[rawPos];
        pxData[pxPos] = pixel;
        pxData[pxPos + 1] = pixel;
        pxData[pxPos + 2] = pixel;
        pxData[pxPos + 3] = 255;
      },
      // 2 - LA
      // 0: 0, 1: 0, 2: 0, 3: 1
      function(pxData, data, pxPos, rawPos) {
        if (rawPos + 1 >= data.length) {
          throw new Error("Ran out of data");
        }
        let pixel = data[rawPos];
        pxData[pxPos] = pixel;
        pxData[pxPos + 1] = pixel;
        pxData[pxPos + 2] = pixel;
        pxData[pxPos + 3] = data[rawPos + 1];
      },
      // 3 - RGB
      // 0: 0, 1: 1, 2: 2, 3: 0xff
      function(pxData, data, pxPos, rawPos) {
        if (rawPos + 2 >= data.length) {
          throw new Error("Ran out of data");
        }
        pxData[pxPos] = data[rawPos];
        pxData[pxPos + 1] = data[rawPos + 1];
        pxData[pxPos + 2] = data[rawPos + 2];
        pxData[pxPos + 3] = 255;
      },
      // 4 - RGBA
      // 0: 0, 1: 1, 2: 2, 3: 3
      function(pxData, data, pxPos, rawPos) {
        if (rawPos + 3 >= data.length) {
          throw new Error("Ran out of data");
        }
        pxData[pxPos] = data[rawPos];
        pxData[pxPos + 1] = data[rawPos + 1];
        pxData[pxPos + 2] = data[rawPos + 2];
        pxData[pxPos + 3] = data[rawPos + 3];
      }
    ];
    var pixelBppCustomMapper = [
      // 0 - dummy entry
      function() {
      },
      // 1 - L
      // 0: 0, 1: 0, 2: 0, 3: 0xff
      function(pxData, pixelData, pxPos, maxBit) {
        let pixel = pixelData[0];
        pxData[pxPos] = pixel;
        pxData[pxPos + 1] = pixel;
        pxData[pxPos + 2] = pixel;
        pxData[pxPos + 3] = maxBit;
      },
      // 2 - LA
      // 0: 0, 1: 0, 2: 0, 3: 1
      function(pxData, pixelData, pxPos) {
        let pixel = pixelData[0];
        pxData[pxPos] = pixel;
        pxData[pxPos + 1] = pixel;
        pxData[pxPos + 2] = pixel;
        pxData[pxPos + 3] = pixelData[1];
      },
      // 3 - RGB
      // 0: 0, 1: 1, 2: 2, 3: 0xff
      function(pxData, pixelData, pxPos, maxBit) {
        pxData[pxPos] = pixelData[0];
        pxData[pxPos + 1] = pixelData[1];
        pxData[pxPos + 2] = pixelData[2];
        pxData[pxPos + 3] = maxBit;
      },
      // 4 - RGBA
      // 0: 0, 1: 1, 2: 2, 3: 3
      function(pxData, pixelData, pxPos) {
        pxData[pxPos] = pixelData[0];
        pxData[pxPos + 1] = pixelData[1];
        pxData[pxPos + 2] = pixelData[2];
        pxData[pxPos + 3] = pixelData[3];
      }
    ];
    function bitRetriever(data, depth) {
      let leftOver = [];
      let i = 0;
      function split() {
        if (i === data.length) {
          throw new Error("Ran out of data");
        }
        let byte = data[i];
        i++;
        let byte8, byte7, byte6, byte5, byte4, byte3, byte2, byte1;
        switch (depth) {
          default:
            throw new Error("unrecognised depth");
          case 16:
            byte2 = data[i];
            i++;
            leftOver.push((byte << 8) + byte2);
            break;
          case 4:
            byte2 = byte & 15;
            byte1 = byte >> 4;
            leftOver.push(byte1, byte2);
            break;
          case 2:
            byte4 = byte & 3;
            byte3 = byte >> 2 & 3;
            byte2 = byte >> 4 & 3;
            byte1 = byte >> 6 & 3;
            leftOver.push(byte1, byte2, byte3, byte4);
            break;
          case 1:
            byte8 = byte & 1;
            byte7 = byte >> 1 & 1;
            byte6 = byte >> 2 & 1;
            byte5 = byte >> 3 & 1;
            byte4 = byte >> 4 & 1;
            byte3 = byte >> 5 & 1;
            byte2 = byte >> 6 & 1;
            byte1 = byte >> 7 & 1;
            leftOver.push(byte1, byte2, byte3, byte4, byte5, byte6, byte7, byte8);
            break;
        }
      }
      return {
        get: function(count) {
          while (leftOver.length < count) {
            split();
          }
          let returner = leftOver.slice(0, count);
          leftOver = leftOver.slice(count);
          return returner;
        },
        resetAfterLine: function() {
          leftOver.length = 0;
        },
        end: function() {
          if (i !== data.length) {
            throw new Error("extra data found");
          }
        }
      };
    }
    function mapImage8Bit(image, pxData, getPxPos, bpp, data, rawPos) {
      let imageWidth = image.width;
      let imageHeight = image.height;
      let imagePass = image.index;
      for (let y = 0; y < imageHeight; y++) {
        for (let x = 0; x < imageWidth; x++) {
          let pxPos = getPxPos(x, y, imagePass);
          pixelBppMapper[bpp](pxData, data, pxPos, rawPos);
          rawPos += bpp;
        }
      }
      return rawPos;
    }
    function mapImageCustomBit(image, pxData, getPxPos, bpp, bits, maxBit) {
      let imageWidth = image.width;
      let imageHeight = image.height;
      let imagePass = image.index;
      for (let y = 0; y < imageHeight; y++) {
        for (let x = 0; x < imageWidth; x++) {
          let pixelData = bits.get(bpp);
          let pxPos = getPxPos(x, y, imagePass);
          pixelBppCustomMapper[bpp](pxData, pixelData, pxPos, maxBit);
        }
        bits.resetAfterLine();
      }
    }
    exports.dataToBitMap = function(data, bitmapInfo) {
      let width = bitmapInfo.width;
      let height = bitmapInfo.height;
      let depth = bitmapInfo.depth;
      let bpp = bitmapInfo.bpp;
      let interlace = bitmapInfo.interlace;
      let bits;
      if (depth !== 8) {
        bits = bitRetriever(data, depth);
      }
      let pxData;
      if (depth <= 8) {
        pxData = Buffer.alloc(width * height * 4);
      } else {
        pxData = new Uint16Array(width * height * 4);
      }
      let maxBit = Math.pow(2, depth) - 1;
      let rawPos = 0;
      let images;
      let getPxPos;
      if (interlace) {
        images = interlaceUtils.getImagePasses(width, height);
        getPxPos = interlaceUtils.getInterlaceIterator(width, height);
      } else {
        let nonInterlacedPxPos = 0;
        getPxPos = function() {
          let returner = nonInterlacedPxPos;
          nonInterlacedPxPos += 4;
          return returner;
        };
        images = [{ width, height }];
      }
      for (let imageIndex = 0; imageIndex < images.length; imageIndex++) {
        if (depth === 8) {
          rawPos = mapImage8Bit(
            images[imageIndex],
            pxData,
            getPxPos,
            bpp,
            data,
            rawPos
          );
        } else {
          mapImageCustomBit(
            images[imageIndex],
            pxData,
            getPxPos,
            bpp,
            bits,
            maxBit
          );
        }
      }
      if (depth === 8) {
        if (rawPos !== data.length) {
          throw new Error("extra data found");
        }
      } else {
        bits.end();
      }
      return pxData;
    };
  }
});

// node_modules/pngjs/lib/format-normaliser.js
var require_format_normaliser = __commonJS({
  "node_modules/pngjs/lib/format-normaliser.js"(exports, module) {
    "use strict";
    function dePalette(indata, outdata, width, height, palette) {
      let pxPos = 0;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          let color = palette[indata[pxPos]];
          if (!color) {
            throw new Error("index " + indata[pxPos] + " not in palette");
          }
          for (let i = 0; i < 4; i++) {
            outdata[pxPos + i] = color[i];
          }
          pxPos += 4;
        }
      }
    }
    function replaceTransparentColor(indata, outdata, width, height, transColor) {
      let pxPos = 0;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          let makeTrans = false;
          if (transColor.length === 1) {
            if (transColor[0] === indata[pxPos]) {
              makeTrans = true;
            }
          } else if (transColor[0] === indata[pxPos] && transColor[1] === indata[pxPos + 1] && transColor[2] === indata[pxPos + 2]) {
            makeTrans = true;
          }
          if (makeTrans) {
            for (let i = 0; i < 4; i++) {
              outdata[pxPos + i] = 0;
            }
          }
          pxPos += 4;
        }
      }
    }
    function scaleDepth(indata, outdata, width, height, depth) {
      let maxOutSample = 255;
      let maxInSample = Math.pow(2, depth) - 1;
      let pxPos = 0;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          for (let i = 0; i < 4; i++) {
            outdata[pxPos + i] = Math.floor(
              indata[pxPos + i] * maxOutSample / maxInSample + 0.5
            );
          }
          pxPos += 4;
        }
      }
    }
    module.exports = function(indata, imageData, skipRescale = false) {
      let depth = imageData.depth;
      let width = imageData.width;
      let height = imageData.height;
      let colorType = imageData.colorType;
      let transColor = imageData.transColor;
      let palette = imageData.palette;
      let outdata = indata;
      if (colorType === 3) {
        dePalette(indata, outdata, width, height, palette);
      } else {
        if (transColor) {
          replaceTransparentColor(indata, outdata, width, height, transColor);
        }
        if (depth !== 8 && !skipRescale) {
          if (depth === 16) {
            outdata = Buffer.alloc(width * height * 4);
          }
          scaleDepth(indata, outdata, width, height, depth);
        }
      }
      return outdata;
    };
  }
});

// node_modules/pngjs/lib/parser-async.js
var require_parser_async = __commonJS({
  "node_modules/pngjs/lib/parser-async.js"(exports, module) {
    "use strict";
    var util = __require("util");
    var zlib = __require("zlib");
    var ChunkStream = require_chunkstream();
    var FilterAsync = require_filter_parse_async();
    var Parser = require_parser();
    var bitmapper = require_bitmapper();
    var formatNormaliser = require_format_normaliser();
    var ParserAsync = module.exports = function(options) {
      ChunkStream.call(this);
      this._parser = new Parser(options, {
        read: this.read.bind(this),
        error: this._handleError.bind(this),
        metadata: this._handleMetaData.bind(this),
        gamma: this.emit.bind(this, "gamma"),
        palette: this._handlePalette.bind(this),
        transColor: this._handleTransColor.bind(this),
        finished: this._finished.bind(this),
        inflateData: this._inflateData.bind(this),
        simpleTransparency: this._simpleTransparency.bind(this),
        headersFinished: this._headersFinished.bind(this)
      });
      this._options = options;
      this.writable = true;
      this._parser.start();
    };
    util.inherits(ParserAsync, ChunkStream);
    ParserAsync.prototype._handleError = function(err) {
      this.emit("error", err);
      this.writable = false;
      this.destroy();
      if (this._inflate && this._inflate.destroy) {
        this._inflate.destroy();
      }
      if (this._filter) {
        this._filter.destroy();
        this._filter.on("error", function() {
        });
      }
      this.errord = true;
    };
    ParserAsync.prototype._inflateData = function(data) {
      if (!this._inflate) {
        if (this._bitmapInfo.interlace) {
          this._inflate = zlib.createInflate();
          this._inflate.on("error", this.emit.bind(this, "error"));
          this._filter.on("complete", this._complete.bind(this));
          this._inflate.pipe(this._filter);
        } else {
          let rowSize = (this._bitmapInfo.width * this._bitmapInfo.bpp * this._bitmapInfo.depth + 7 >> 3) + 1;
          let imageSize2 = rowSize * this._bitmapInfo.height;
          let chunkSize = Math.max(imageSize2, zlib.Z_MIN_CHUNK);
          this._inflate = zlib.createInflate({ chunkSize });
          let leftToInflate = imageSize2;
          let emitError = this.emit.bind(this, "error");
          this._inflate.on("error", function(err) {
            if (!leftToInflate) {
              return;
            }
            emitError(err);
          });
          this._filter.on("complete", this._complete.bind(this));
          let filterWrite = this._filter.write.bind(this._filter);
          this._inflate.on("data", function(chunk) {
            if (!leftToInflate) {
              return;
            }
            if (chunk.length > leftToInflate) {
              chunk = chunk.slice(0, leftToInflate);
            }
            leftToInflate -= chunk.length;
            filterWrite(chunk);
          });
          this._inflate.on("end", this._filter.end.bind(this._filter));
        }
      }
      this._inflate.write(data);
    };
    ParserAsync.prototype._handleMetaData = function(metaData) {
      this._metaData = metaData;
      this._bitmapInfo = Object.create(metaData);
      this._filter = new FilterAsync(this._bitmapInfo);
    };
    ParserAsync.prototype._handleTransColor = function(transColor) {
      this._bitmapInfo.transColor = transColor;
    };
    ParserAsync.prototype._handlePalette = function(palette) {
      this._bitmapInfo.palette = palette;
    };
    ParserAsync.prototype._simpleTransparency = function() {
      this._metaData.alpha = true;
    };
    ParserAsync.prototype._headersFinished = function() {
      this.emit("metadata", this._metaData);
    };
    ParserAsync.prototype._finished = function() {
      if (this.errord) {
        return;
      }
      if (!this._inflate) {
        this.emit("error", "No Inflate block");
      } else {
        this._inflate.end();
      }
    };
    ParserAsync.prototype._complete = function(filteredData) {
      if (this.errord) {
        return;
      }
      let normalisedBitmapData;
      try {
        let bitmapData = bitmapper.dataToBitMap(filteredData, this._bitmapInfo);
        normalisedBitmapData = formatNormaliser(
          bitmapData,
          this._bitmapInfo,
          this._options.skipRescale
        );
        bitmapData = null;
      } catch (ex) {
        this._handleError(ex);
        return;
      }
      this.emit("parsed", normalisedBitmapData);
    };
  }
});

// node_modules/pngjs/lib/bitpacker.js
var require_bitpacker = __commonJS({
  "node_modules/pngjs/lib/bitpacker.js"(exports, module) {
    "use strict";
    var constants = require_constants();
    module.exports = function(dataIn, width, height, options) {
      let outHasAlpha = [constants.COLORTYPE_COLOR_ALPHA, constants.COLORTYPE_ALPHA].indexOf(
        options.colorType
      ) !== -1;
      if (options.colorType === options.inputColorType) {
        let bigEndian = (function() {
          let buffer = new ArrayBuffer(2);
          new DataView(buffer).setInt16(
            0,
            256,
            true
            /* littleEndian */
          );
          return new Int16Array(buffer)[0] !== 256;
        })();
        if (options.bitDepth === 8 || options.bitDepth === 16 && bigEndian) {
          return dataIn;
        }
      }
      let data = options.bitDepth !== 16 ? dataIn : new Uint16Array(dataIn.buffer);
      let maxValue = 255;
      let inBpp = constants.COLORTYPE_TO_BPP_MAP[options.inputColorType];
      if (inBpp === 4 && !options.inputHasAlpha) {
        inBpp = 3;
      }
      let outBpp = constants.COLORTYPE_TO_BPP_MAP[options.colorType];
      if (options.bitDepth === 16) {
        maxValue = 65535;
        outBpp *= 2;
      }
      let outData = Buffer.alloc(width * height * outBpp);
      let inIndex = 0;
      let outIndex = 0;
      let bgColor = options.bgColor || {};
      if (bgColor.red === void 0) {
        bgColor.red = maxValue;
      }
      if (bgColor.green === void 0) {
        bgColor.green = maxValue;
      }
      if (bgColor.blue === void 0) {
        bgColor.blue = maxValue;
      }
      function getRGBA() {
        let red;
        let green;
        let blue;
        let alpha = maxValue;
        switch (options.inputColorType) {
          case constants.COLORTYPE_COLOR_ALPHA:
            alpha = data[inIndex + 3];
            red = data[inIndex];
            green = data[inIndex + 1];
            blue = data[inIndex + 2];
            break;
          case constants.COLORTYPE_COLOR:
            red = data[inIndex];
            green = data[inIndex + 1];
            blue = data[inIndex + 2];
            break;
          case constants.COLORTYPE_ALPHA:
            alpha = data[inIndex + 1];
            red = data[inIndex];
            green = red;
            blue = red;
            break;
          case constants.COLORTYPE_GRAYSCALE:
            red = data[inIndex];
            green = red;
            blue = red;
            break;
          default:
            throw new Error(
              "input color type:" + options.inputColorType + " is not supported at present"
            );
        }
        if (options.inputHasAlpha) {
          if (!outHasAlpha) {
            alpha /= maxValue;
            red = Math.min(
              Math.max(Math.round((1 - alpha) * bgColor.red + alpha * red), 0),
              maxValue
            );
            green = Math.min(
              Math.max(Math.round((1 - alpha) * bgColor.green + alpha * green), 0),
              maxValue
            );
            blue = Math.min(
              Math.max(Math.round((1 - alpha) * bgColor.blue + alpha * blue), 0),
              maxValue
            );
          }
        }
        return { red, green, blue, alpha };
      }
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          let rgba = getRGBA(data, inIndex);
          switch (options.colorType) {
            case constants.COLORTYPE_COLOR_ALPHA:
            case constants.COLORTYPE_COLOR:
              if (options.bitDepth === 8) {
                outData[outIndex] = rgba.red;
                outData[outIndex + 1] = rgba.green;
                outData[outIndex + 2] = rgba.blue;
                if (outHasAlpha) {
                  outData[outIndex + 3] = rgba.alpha;
                }
              } else {
                outData.writeUInt16BE(rgba.red, outIndex);
                outData.writeUInt16BE(rgba.green, outIndex + 2);
                outData.writeUInt16BE(rgba.blue, outIndex + 4);
                if (outHasAlpha) {
                  outData.writeUInt16BE(rgba.alpha, outIndex + 6);
                }
              }
              break;
            case constants.COLORTYPE_ALPHA:
            case constants.COLORTYPE_GRAYSCALE: {
              let grayscale = (rgba.red + rgba.green + rgba.blue) / 3;
              if (options.bitDepth === 8) {
                outData[outIndex] = grayscale;
                if (outHasAlpha) {
                  outData[outIndex + 1] = rgba.alpha;
                }
              } else {
                outData.writeUInt16BE(grayscale, outIndex);
                if (outHasAlpha) {
                  outData.writeUInt16BE(rgba.alpha, outIndex + 2);
                }
              }
              break;
            }
            default:
              throw new Error("unrecognised color Type " + options.colorType);
          }
          inIndex += inBpp;
          outIndex += outBpp;
        }
      }
      return outData;
    };
  }
});

// node_modules/pngjs/lib/filter-pack.js
var require_filter_pack = __commonJS({
  "node_modules/pngjs/lib/filter-pack.js"(exports, module) {
    "use strict";
    var paethPredictor = require_paeth_predictor();
    function filterNone(pxData, pxPos, byteWidth, rawData, rawPos) {
      for (let x = 0; x < byteWidth; x++) {
        rawData[rawPos + x] = pxData[pxPos + x];
      }
    }
    function filterSumNone(pxData, pxPos, byteWidth) {
      let sum = 0;
      let length = pxPos + byteWidth;
      for (let i = pxPos; i < length; i++) {
        sum += Math.abs(pxData[i]);
      }
      return sum;
    }
    function filterSub(pxData, pxPos, byteWidth, rawData, rawPos, bpp) {
      for (let x = 0; x < byteWidth; x++) {
        let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
        let val = pxData[pxPos + x] - left;
        rawData[rawPos + x] = val;
      }
    }
    function filterSumSub(pxData, pxPos, byteWidth, bpp) {
      let sum = 0;
      for (let x = 0; x < byteWidth; x++) {
        let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
        let val = pxData[pxPos + x] - left;
        sum += Math.abs(val);
      }
      return sum;
    }
    function filterUp(pxData, pxPos, byteWidth, rawData, rawPos) {
      for (let x = 0; x < byteWidth; x++) {
        let up = pxPos > 0 ? pxData[pxPos + x - byteWidth] : 0;
        let val = pxData[pxPos + x] - up;
        rawData[rawPos + x] = val;
      }
    }
    function filterSumUp(pxData, pxPos, byteWidth) {
      let sum = 0;
      let length = pxPos + byteWidth;
      for (let x = pxPos; x < length; x++) {
        let up = pxPos > 0 ? pxData[x - byteWidth] : 0;
        let val = pxData[x] - up;
        sum += Math.abs(val);
      }
      return sum;
    }
    function filterAvg(pxData, pxPos, byteWidth, rawData, rawPos, bpp) {
      for (let x = 0; x < byteWidth; x++) {
        let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
        let up = pxPos > 0 ? pxData[pxPos + x - byteWidth] : 0;
        let val = pxData[pxPos + x] - (left + up >> 1);
        rawData[rawPos + x] = val;
      }
    }
    function filterSumAvg(pxData, pxPos, byteWidth, bpp) {
      let sum = 0;
      for (let x = 0; x < byteWidth; x++) {
        let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
        let up = pxPos > 0 ? pxData[pxPos + x - byteWidth] : 0;
        let val = pxData[pxPos + x] - (left + up >> 1);
        sum += Math.abs(val);
      }
      return sum;
    }
    function filterPaeth(pxData, pxPos, byteWidth, rawData, rawPos, bpp) {
      for (let x = 0; x < byteWidth; x++) {
        let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
        let up = pxPos > 0 ? pxData[pxPos + x - byteWidth] : 0;
        let upleft = pxPos > 0 && x >= bpp ? pxData[pxPos + x - (byteWidth + bpp)] : 0;
        let val = pxData[pxPos + x] - paethPredictor(left, up, upleft);
        rawData[rawPos + x] = val;
      }
    }
    function filterSumPaeth(pxData, pxPos, byteWidth, bpp) {
      let sum = 0;
      for (let x = 0; x < byteWidth; x++) {
        let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
        let up = pxPos > 0 ? pxData[pxPos + x - byteWidth] : 0;
        let upleft = pxPos > 0 && x >= bpp ? pxData[pxPos + x - (byteWidth + bpp)] : 0;
        let val = pxData[pxPos + x] - paethPredictor(left, up, upleft);
        sum += Math.abs(val);
      }
      return sum;
    }
    var filters = {
      0: filterNone,
      1: filterSub,
      2: filterUp,
      3: filterAvg,
      4: filterPaeth
    };
    var filterSums = {
      0: filterSumNone,
      1: filterSumSub,
      2: filterSumUp,
      3: filterSumAvg,
      4: filterSumPaeth
    };
    module.exports = function(pxData, width, height, options, bpp) {
      let filterTypes;
      if (!("filterType" in options) || options.filterType === -1) {
        filterTypes = [0, 1, 2, 3, 4];
      } else if (typeof options.filterType === "number") {
        filterTypes = [options.filterType];
      } else {
        throw new Error("unrecognised filter types");
      }
      if (options.bitDepth === 16) {
        bpp *= 2;
      }
      let byteWidth = width * bpp;
      let rawPos = 0;
      let pxPos = 0;
      let rawData = Buffer.alloc((byteWidth + 1) * height);
      let sel = filterTypes[0];
      for (let y = 0; y < height; y++) {
        if (filterTypes.length > 1) {
          let min = Infinity;
          for (let i = 0; i < filterTypes.length; i++) {
            let sum = filterSums[filterTypes[i]](pxData, pxPos, byteWidth, bpp);
            if (sum < min) {
              sel = filterTypes[i];
              min = sum;
            }
          }
        }
        rawData[rawPos] = sel;
        rawPos++;
        filters[sel](pxData, pxPos, byteWidth, rawData, rawPos, bpp);
        rawPos += byteWidth;
        pxPos += byteWidth;
      }
      return rawData;
    };
  }
});

// node_modules/pngjs/lib/packer.js
var require_packer = __commonJS({
  "node_modules/pngjs/lib/packer.js"(exports, module) {
    "use strict";
    var constants = require_constants();
    var CrcStream = require_crc();
    var bitPacker = require_bitpacker();
    var filter = require_filter_pack();
    var zlib = __require("zlib");
    var Packer = module.exports = function(options) {
      this._options = options;
      options.deflateChunkSize = options.deflateChunkSize || 32 * 1024;
      options.deflateLevel = options.deflateLevel != null ? options.deflateLevel : 9;
      options.deflateStrategy = options.deflateStrategy != null ? options.deflateStrategy : 3;
      options.inputHasAlpha = options.inputHasAlpha != null ? options.inputHasAlpha : true;
      options.deflateFactory = options.deflateFactory || zlib.createDeflate;
      options.bitDepth = options.bitDepth || 8;
      options.colorType = typeof options.colorType === "number" ? options.colorType : constants.COLORTYPE_COLOR_ALPHA;
      options.inputColorType = typeof options.inputColorType === "number" ? options.inputColorType : constants.COLORTYPE_COLOR_ALPHA;
      if ([
        constants.COLORTYPE_GRAYSCALE,
        constants.COLORTYPE_COLOR,
        constants.COLORTYPE_COLOR_ALPHA,
        constants.COLORTYPE_ALPHA
      ].indexOf(options.colorType) === -1) {
        throw new Error(
          "option color type:" + options.colorType + " is not supported at present"
        );
      }
      if ([
        constants.COLORTYPE_GRAYSCALE,
        constants.COLORTYPE_COLOR,
        constants.COLORTYPE_COLOR_ALPHA,
        constants.COLORTYPE_ALPHA
      ].indexOf(options.inputColorType) === -1) {
        throw new Error(
          "option input color type:" + options.inputColorType + " is not supported at present"
        );
      }
      if (options.bitDepth !== 8 && options.bitDepth !== 16) {
        throw new Error(
          "option bit depth:" + options.bitDepth + " is not supported at present"
        );
      }
    };
    Packer.prototype.getDeflateOptions = function() {
      return {
        chunkSize: this._options.deflateChunkSize,
        level: this._options.deflateLevel,
        strategy: this._options.deflateStrategy
      };
    };
    Packer.prototype.createDeflate = function() {
      return this._options.deflateFactory(this.getDeflateOptions());
    };
    Packer.prototype.filterData = function(data, width, height) {
      let packedData = bitPacker(data, width, height, this._options);
      let bpp = constants.COLORTYPE_TO_BPP_MAP[this._options.colorType];
      let filteredData = filter(packedData, width, height, this._options, bpp);
      return filteredData;
    };
    Packer.prototype._packChunk = function(type, data) {
      let len = data ? data.length : 0;
      let buf = Buffer.alloc(len + 12);
      buf.writeUInt32BE(len, 0);
      buf.writeUInt32BE(type, 4);
      if (data) {
        data.copy(buf, 8);
      }
      buf.writeInt32BE(
        CrcStream.crc32(buf.slice(4, buf.length - 4)),
        buf.length - 4
      );
      return buf;
    };
    Packer.prototype.packGAMA = function(gamma) {
      let buf = Buffer.alloc(4);
      buf.writeUInt32BE(Math.floor(gamma * constants.GAMMA_DIVISION), 0);
      return this._packChunk(constants.TYPE_gAMA, buf);
    };
    Packer.prototype.packIHDR = function(width, height) {
      let buf = Buffer.alloc(13);
      buf.writeUInt32BE(width, 0);
      buf.writeUInt32BE(height, 4);
      buf[8] = this._options.bitDepth;
      buf[9] = this._options.colorType;
      buf[10] = 0;
      buf[11] = 0;
      buf[12] = 0;
      return this._packChunk(constants.TYPE_IHDR, buf);
    };
    Packer.prototype.packIDAT = function(data) {
      return this._packChunk(constants.TYPE_IDAT, data);
    };
    Packer.prototype.packIEND = function() {
      return this._packChunk(constants.TYPE_IEND, null);
    };
  }
});

// node_modules/pngjs/lib/packer-async.js
var require_packer_async = __commonJS({
  "node_modules/pngjs/lib/packer-async.js"(exports, module) {
    "use strict";
    var util = __require("util");
    var Stream = __require("stream");
    var constants = require_constants();
    var Packer = require_packer();
    var PackerAsync = module.exports = function(opt) {
      Stream.call(this);
      let options = opt || {};
      this._packer = new Packer(options);
      this._deflate = this._packer.createDeflate();
      this.readable = true;
    };
    util.inherits(PackerAsync, Stream);
    PackerAsync.prototype.pack = function(data, width, height, gamma) {
      this.emit("data", Buffer.from(constants.PNG_SIGNATURE));
      this.emit("data", this._packer.packIHDR(width, height));
      if (gamma) {
        this.emit("data", this._packer.packGAMA(gamma));
      }
      let filteredData = this._packer.filterData(data, width, height);
      this._deflate.on("error", this.emit.bind(this, "error"));
      this._deflate.on(
        "data",
        function(compressedData) {
          this.emit("data", this._packer.packIDAT(compressedData));
        }.bind(this)
      );
      this._deflate.on(
        "end",
        function() {
          this.emit("data", this._packer.packIEND());
          this.emit("end");
        }.bind(this)
      );
      this._deflate.end(filteredData);
    };
  }
});

// node_modules/pngjs/lib/sync-inflate.js
var require_sync_inflate = __commonJS({
  "node_modules/pngjs/lib/sync-inflate.js"(exports, module) {
    "use strict";
    var assert = __require("assert").ok;
    var zlib = __require("zlib");
    var util = __require("util");
    var kMaxLength = __require("buffer").kMaxLength;
    function Inflate(opts) {
      if (!(this instanceof Inflate)) {
        return new Inflate(opts);
      }
      if (opts && opts.chunkSize < zlib.Z_MIN_CHUNK) {
        opts.chunkSize = zlib.Z_MIN_CHUNK;
      }
      zlib.Inflate.call(this, opts);
      this._offset = this._offset === void 0 ? this._outOffset : this._offset;
      this._buffer = this._buffer || this._outBuffer;
      if (opts && opts.maxLength != null) {
        this._maxLength = opts.maxLength;
      }
    }
    function createInflate(opts) {
      return new Inflate(opts);
    }
    function _close(engine, callback) {
      if (callback) {
        process.nextTick(callback);
      }
      if (!engine._handle) {
        return;
      }
      engine._handle.close();
      engine._handle = null;
    }
    Inflate.prototype._processChunk = function(chunk, flushFlag, asyncCb) {
      if (typeof asyncCb === "function") {
        return zlib.Inflate._processChunk.call(this, chunk, flushFlag, asyncCb);
      }
      let self = this;
      let availInBefore = chunk && chunk.length;
      let availOutBefore = this._chunkSize - this._offset;
      let leftToInflate = this._maxLength;
      let inOff = 0;
      let buffers = [];
      let nread = 0;
      let error;
      this.on("error", function(err) {
        error = err;
      });
      function handleChunk(availInAfter, availOutAfter) {
        if (self._hadError) {
          return;
        }
        let have = availOutBefore - availOutAfter;
        assert(have >= 0, "have should not go down");
        if (have > 0) {
          let out = self._buffer.slice(self._offset, self._offset + have);
          self._offset += have;
          if (out.length > leftToInflate) {
            out = out.slice(0, leftToInflate);
          }
          buffers.push(out);
          nread += out.length;
          leftToInflate -= out.length;
          if (leftToInflate === 0) {
            return false;
          }
        }
        if (availOutAfter === 0 || self._offset >= self._chunkSize) {
          availOutBefore = self._chunkSize;
          self._offset = 0;
          self._buffer = Buffer.allocUnsafe(self._chunkSize);
        }
        if (availOutAfter === 0) {
          inOff += availInBefore - availInAfter;
          availInBefore = availInAfter;
          return true;
        }
        return false;
      }
      assert(this._handle, "zlib binding closed");
      let res;
      do {
        res = this._handle.writeSync(
          flushFlag,
          chunk,
          // in
          inOff,
          // in_off
          availInBefore,
          // in_len
          this._buffer,
          // out
          this._offset,
          //out_off
          availOutBefore
        );
        res = res || this._writeState;
      } while (!this._hadError && handleChunk(res[0], res[1]));
      if (this._hadError) {
        throw error;
      }
      if (nread >= kMaxLength) {
        _close(this);
        throw new RangeError(
          "Cannot create final Buffer. It would be larger than 0x" + kMaxLength.toString(16) + " bytes"
        );
      }
      let buf = Buffer.concat(buffers, nread);
      _close(this);
      return buf;
    };
    util.inherits(Inflate, zlib.Inflate);
    function zlibBufferSync(engine, buffer) {
      if (typeof buffer === "string") {
        buffer = Buffer.from(buffer);
      }
      if (!(buffer instanceof Buffer)) {
        throw new TypeError("Not a string or buffer");
      }
      let flushFlag = engine._finishFlushFlag;
      if (flushFlag == null) {
        flushFlag = zlib.Z_FINISH;
      }
      return engine._processChunk(buffer, flushFlag);
    }
    function inflateSync(buffer, opts) {
      return zlibBufferSync(new Inflate(opts), buffer);
    }
    module.exports = exports = inflateSync;
    exports.Inflate = Inflate;
    exports.createInflate = createInflate;
    exports.inflateSync = inflateSync;
  }
});

// node_modules/pngjs/lib/sync-reader.js
var require_sync_reader = __commonJS({
  "node_modules/pngjs/lib/sync-reader.js"(exports, module) {
    "use strict";
    var SyncReader = module.exports = function(buffer) {
      this._buffer = buffer;
      this._reads = [];
    };
    SyncReader.prototype.read = function(length, callback) {
      this._reads.push({
        length: Math.abs(length),
        // if length < 0 then at most this length
        allowLess: length < 0,
        func: callback
      });
    };
    SyncReader.prototype.process = function() {
      while (this._reads.length > 0 && this._buffer.length) {
        let read = this._reads[0];
        if (this._buffer.length && (this._buffer.length >= read.length || read.allowLess)) {
          this._reads.shift();
          let buf = this._buffer;
          this._buffer = buf.slice(read.length);
          read.func.call(this, buf.slice(0, read.length));
        } else {
          break;
        }
      }
      if (this._reads.length > 0) {
        throw new Error("There are some read requests waitng on finished stream");
      }
      if (this._buffer.length > 0) {
        throw new Error("unrecognised content at end of stream");
      }
    };
  }
});

// node_modules/pngjs/lib/filter-parse-sync.js
var require_filter_parse_sync = __commonJS({
  "node_modules/pngjs/lib/filter-parse-sync.js"(exports) {
    "use strict";
    var SyncReader = require_sync_reader();
    var Filter = require_filter_parse();
    exports.process = function(inBuffer, bitmapInfo) {
      let outBuffers = [];
      let reader = new SyncReader(inBuffer);
      let filter = new Filter(bitmapInfo, {
        read: reader.read.bind(reader),
        write: function(bufferPart) {
          outBuffers.push(bufferPart);
        },
        complete: function() {
        }
      });
      filter.start();
      reader.process();
      return Buffer.concat(outBuffers);
    };
  }
});

// node_modules/pngjs/lib/parser-sync.js
var require_parser_sync = __commonJS({
  "node_modules/pngjs/lib/parser-sync.js"(exports, module) {
    "use strict";
    var hasSyncZlib = true;
    var zlib = __require("zlib");
    var inflateSync = require_sync_inflate();
    if (!zlib.deflateSync) {
      hasSyncZlib = false;
    }
    var SyncReader = require_sync_reader();
    var FilterSync = require_filter_parse_sync();
    var Parser = require_parser();
    var bitmapper = require_bitmapper();
    var formatNormaliser = require_format_normaliser();
    module.exports = function(buffer, options) {
      if (!hasSyncZlib) {
        throw new Error(
          "To use the sync capability of this library in old node versions, please pin pngjs to v2.3.0"
        );
      }
      let err;
      function handleError(_err_) {
        err = _err_;
      }
      let metaData;
      function handleMetaData(_metaData_) {
        metaData = _metaData_;
      }
      function handleTransColor(transColor) {
        metaData.transColor = transColor;
      }
      function handlePalette(palette) {
        metaData.palette = palette;
      }
      function handleSimpleTransparency() {
        metaData.alpha = true;
      }
      let gamma;
      function handleGamma(_gamma_) {
        gamma = _gamma_;
      }
      let inflateDataList = [];
      function handleInflateData(inflatedData2) {
        inflateDataList.push(inflatedData2);
      }
      let reader = new SyncReader(buffer);
      let parser = new Parser(options, {
        read: reader.read.bind(reader),
        error: handleError,
        metadata: handleMetaData,
        gamma: handleGamma,
        palette: handlePalette,
        transColor: handleTransColor,
        inflateData: handleInflateData,
        simpleTransparency: handleSimpleTransparency
      });
      parser.start();
      reader.process();
      if (err) {
        throw err;
      }
      let inflateData = Buffer.concat(inflateDataList);
      inflateDataList.length = 0;
      let inflatedData;
      if (metaData.interlace) {
        inflatedData = zlib.inflateSync(inflateData);
      } else {
        let rowSize = (metaData.width * metaData.bpp * metaData.depth + 7 >> 3) + 1;
        let imageSize2 = rowSize * metaData.height;
        inflatedData = inflateSync(inflateData, {
          chunkSize: imageSize2,
          maxLength: imageSize2
        });
      }
      inflateData = null;
      if (!inflatedData || !inflatedData.length) {
        throw new Error("bad png - invalid inflate data response");
      }
      let unfilteredData = FilterSync.process(inflatedData, metaData);
      inflateData = null;
      let bitmapData = bitmapper.dataToBitMap(unfilteredData, metaData);
      unfilteredData = null;
      let normalisedBitmapData = formatNormaliser(
        bitmapData,
        metaData,
        options.skipRescale
      );
      metaData.data = normalisedBitmapData;
      metaData.gamma = gamma || 0;
      return metaData;
    };
  }
});

// node_modules/pngjs/lib/packer-sync.js
var require_packer_sync = __commonJS({
  "node_modules/pngjs/lib/packer-sync.js"(exports, module) {
    "use strict";
    var hasSyncZlib = true;
    var zlib = __require("zlib");
    if (!zlib.deflateSync) {
      hasSyncZlib = false;
    }
    var constants = require_constants();
    var Packer = require_packer();
    module.exports = function(metaData, opt) {
      if (!hasSyncZlib) {
        throw new Error(
          "To use the sync capability of this library in old node versions, please pin pngjs to v2.3.0"
        );
      }
      let options = opt || {};
      let packer = new Packer(options);
      let chunks = [];
      chunks.push(Buffer.from(constants.PNG_SIGNATURE));
      chunks.push(packer.packIHDR(metaData.width, metaData.height));
      if (metaData.gamma) {
        chunks.push(packer.packGAMA(metaData.gamma));
      }
      let filteredData = packer.filterData(
        metaData.data,
        metaData.width,
        metaData.height
      );
      let compressedData = zlib.deflateSync(
        filteredData,
        packer.getDeflateOptions()
      );
      filteredData = null;
      if (!compressedData || !compressedData.length) {
        throw new Error("bad png - invalid compressed data response");
      }
      chunks.push(packer.packIDAT(compressedData));
      chunks.push(packer.packIEND());
      return Buffer.concat(chunks);
    };
  }
});

// node_modules/pngjs/lib/png-sync.js
var require_png_sync = __commonJS({
  "node_modules/pngjs/lib/png-sync.js"(exports) {
    "use strict";
    var parse = require_parser_sync();
    var pack = require_packer_sync();
    exports.read = function(buffer, options) {
      return parse(buffer, options || {});
    };
    exports.write = function(png2, options) {
      return pack(png2, options);
    };
  }
});

// node_modules/pngjs/lib/png.js
var require_png = __commonJS({
  "node_modules/pngjs/lib/png.js"(exports) {
    "use strict";
    var util = __require("util");
    var Stream = __require("stream");
    var Parser = require_parser_async();
    var Packer = require_packer_async();
    var PNGSync = require_png_sync();
    var PNG = exports.PNG = function(options) {
      Stream.call(this);
      options = options || {};
      this.width = options.width | 0;
      this.height = options.height | 0;
      this.data = this.width > 0 && this.height > 0 ? Buffer.alloc(4 * this.width * this.height) : null;
      if (options.fill && this.data) {
        this.data.fill(0);
      }
      this.gamma = 0;
      this.readable = this.writable = true;
      this._parser = new Parser(options);
      this._parser.on("error", this.emit.bind(this, "error"));
      this._parser.on("close", this._handleClose.bind(this));
      this._parser.on("metadata", this._metadata.bind(this));
      this._parser.on("gamma", this._gamma.bind(this));
      this._parser.on(
        "parsed",
        function(data) {
          this.data = data;
          this.emit("parsed", data);
        }.bind(this)
      );
      this._packer = new Packer(options);
      this._packer.on("data", this.emit.bind(this, "data"));
      this._packer.on("end", this.emit.bind(this, "end"));
      this._parser.on("close", this._handleClose.bind(this));
      this._packer.on("error", this.emit.bind(this, "error"));
    };
    util.inherits(PNG, Stream);
    PNG.sync = PNGSync;
    PNG.prototype.pack = function() {
      if (!this.data || !this.data.length) {
        this.emit("error", "No data provided");
        return this;
      }
      process.nextTick(
        function() {
          this._packer.pack(this.data, this.width, this.height, this.gamma);
        }.bind(this)
      );
      return this;
    };
    PNG.prototype.parse = function(data, callback) {
      if (callback) {
        let onParsed, onError;
        onParsed = function(parsedData) {
          this.removeListener("error", onError);
          this.data = parsedData;
          callback(null, this);
        }.bind(this);
        onError = function(err) {
          this.removeListener("parsed", onParsed);
          callback(err, null);
        }.bind(this);
        this.once("parsed", onParsed);
        this.once("error", onError);
      }
      this.end(data);
      return this;
    };
    PNG.prototype.write = function(data) {
      this._parser.write(data);
      return true;
    };
    PNG.prototype.end = function(data) {
      this._parser.end(data);
    };
    PNG.prototype._metadata = function(metadata) {
      this.width = metadata.width;
      this.height = metadata.height;
      this.emit("metadata", metadata);
    };
    PNG.prototype._gamma = function(gamma) {
      this.gamma = gamma;
    };
    PNG.prototype._handleClose = function() {
      if (!this._parser.writable && !this._packer.readable) {
        this.emit("close");
      }
    };
    PNG.bitblt = function(src, dst, srcX, srcY, width, height, deltaX, deltaY) {
      srcX |= 0;
      srcY |= 0;
      width |= 0;
      height |= 0;
      deltaX |= 0;
      deltaY |= 0;
      if (srcX > src.width || srcY > src.height || srcX + width > src.width || srcY + height > src.height) {
        throw new Error("bitblt reading outside image");
      }
      if (deltaX > dst.width || deltaY > dst.height || deltaX + width > dst.width || deltaY + height > dst.height) {
        throw new Error("bitblt writing outside image");
      }
      for (let y = 0; y < height; y++) {
        src.data.copy(
          dst.data,
          (deltaY + y) * dst.width + deltaX << 2,
          (srcY + y) * src.width + srcX << 2,
          (srcY + y) * src.width + srcX + width << 2
        );
      }
    };
    PNG.prototype.bitblt = function(dst, srcX, srcY, width, height, deltaX, deltaY) {
      PNG.bitblt(this, dst, srcX, srcY, width, height, deltaX, deltaY);
      return this;
    };
    PNG.adjustGamma = function(src) {
      if (src.gamma) {
        for (let y = 0; y < src.height; y++) {
          for (let x = 0; x < src.width; x++) {
            let idx = src.width * y + x << 2;
            for (let i = 0; i < 3; i++) {
              let sample = src.data[idx + i] / 255;
              sample = Math.pow(sample, 1 / 2.2 / src.gamma);
              src.data[idx + i] = Math.round(sample * 255);
            }
          }
        }
        src.gamma = 0;
      }
    };
    PNG.prototype.adjustGamma = function() {
      PNG.adjustGamma(this);
    };
  }
});

// src/server.mjs
var import_pngjs = __toESM(require_png(), 1);
import fs from "node:fs/promises";
import path from "node:path";
import { randomInt, randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";

// src/appearance.mjs
var text = (value, limit) => typeof value === "string" ? value.trim().slice(0, limit) : "";
var englishText = (value) => String(value ?? "").normalize("NFKD").replace(new RegExp("\\p{Mark}", "gu"), "").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[‐‑‒–—−]/g, "-").trim();
var isEnglish = (value) => /^[\x20-\x7e\s]*$/.test(value);
function appearanceSource(person) {
  return text(person.appearance, 2400) || text(person.persona, 2400) || text(person.name, 100);
}
function profileAppearance(profile) {
  const prepared = text(profile?.imageAppearance, 2400);
  if (prepared) return prepared;
  const card = String(profile?.base_prompt ?? "");
  const heading = /^##[ \t]*你的外观[ \t]*[:：]?[ \t]*\r?$/m.exec(card);
  if (!heading) return "";
  return text(card.slice(heading.index + heading[0].length).split(/^#{1,2}[ \t]+/m, 1)[0], 2400);
}

// web/catalog.js
var PLAYER = "player";
var START_CASH = 400;
var START_BONUS = 120;
var PHOTO_TIERS = {
  glamour: { label: "\u5199\u771F", price: 30 },
  boudoir: { label: "\u8F7B\u88C5\u5199\u771F", price: 60 },
  uncovered: { label: "\u88F8\u8EAB\u5199\u771F", price: 100 }
};
var coinFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
var money = (amount) => (amount < 0 ? "\u2212" : "") + "$" + coinFormat.format(Math.abs(amount));
var CAST = {
  player: { name: "\u4F60", color: "#f2ca79", reserve: 0 },
  lan: { name: "\u5C9A", color: "#fb829d", reserve: 95 },
  fei: { name: "\u7EEF", color: "#82d5c0", reserve: 55 },
  rin: { name: "\u51DB", color: "#a9b5ec", reserve: 115 }
};
var BOARD = [
  { name: "\u9713\u8679\u5165\u53E3", type: "start", icon: "door", hint: "\u7ECF\u8FC7\u9886 " + money(START_BONUS), description: "\u5237\u8FC7\u95E8\u53E3\u7684\u94DC\u724C\uFF0C\u8857\u533A\u7684\u4E00\u665A\u6B63\u5F0F\u5F00\u573A\u3002\u7ED5\u8857\u4E00\u5708\u56DE\u6765\uFF0C\u53EF\u4EE5\u9886\u65B0\u4E00\u8F6E\u7684\u8425\u4E1A\u91D1\u3002" },
  { name: "\u51B0\u543B\u5427\u53F0", type: "property", icon: "glass", price: 145, rent: 32, street: "teal", description: "\u7EFF\u73BB\u7483\u5427\u53F0\u7559\u7740\u4E00\u6392\u9AD8\u811A\u51F3\uFF0C\u51B0\u9547\u8584\u8377\u9152\u4E0A\u684C\u65F6\uFF0C\u676F\u6CBF\u603B\u6401\u7740\u4E00\u7C92\u51B0\u3002" },
  { name: "\u673A\u4F1A", type: "chance", icon: "spark", hint: "\u62BD\u673A\u4F1A\u5361", description: "\u4FE1\u7BB1\u4E0A\u522B\u7740\u4E00\u5C01\u5199\u7740\u4F60\u540D\u5B57\u7684\u624B\u9012\u4FBF\u7B3A\u3002\u62C6\u5F00\u770B\u770B\u662F\u54EA\u4F4D\u90BB\u5C45\u6709\u4E8B\u76F8\u9080\u3002" },
  { name: "\u591C\u6D74\u65C5\u9986", type: "property", icon: "bed", price: 290, rent: 80, street: "rose", description: "\u5BA2\u623F\u7684\u6696\u706F\u6574\u591C\u4EAE\u7740\uFF0C\u6D74\u5BA4\u51FA\u6765\u4FBF\u662F\u6302\u7740\u8F6F\u5E18\u7684\u77EE\u5E8A\u3002" },
  { name: "\u94F6\u884C", type: "bank", icon: "landmark", hint: "\u62B5\u62BC\u3001\u8FD8\u6B3E\u548C\u8D4E\u8863", description: "\u67DC\u53F0\u6309\u5730\u5951\u4F30\u503C\u7684\u4E00\u534A\u653E\u6B3E\u3002\u7ECF\u8FC7\u6216\u505C\u5230\u8FD9\u91CC\u65F6\uFF0C\u5148\u7ED3\u6E05\u5230\u671F\u501F\u6B3E\uFF0C\u4E5F\u53EF\u8D4E\u56DE\u8F6C\u5B58\u94F6\u884C\u7684\u8863\u7269\u3002" },
  { name: "\u8D64\u7130\u8273\u821E\u5385", type: "property", icon: "music", price: 190, rent: 45, street: "gold", description: "\u7EA2\u706F\u6CBF\u7740\u821E\u6746\u4E00\u904D\u904D\u626B\u8FC7\uFF0C\u53F0\u6CBF\u53EA\u7559\u591F\u89C2\u4F17\u7AD9\u4E00\u6392\u7684\u4F4D\u7F6E\u3002" },
  { name: "\u8BD5\u8DA3\u73A9\u5177\u5C4B", type: "property", icon: "bag", price: 180, rent: 42, street: "rose", description: "\u78E8\u7802\u73BB\u7483\u540E\u7684\u8BD5\u7528\u533A\u6446\u7740\u5C0F\u4EF6\u73A9\u5177\uFF0C\u67DC\u53F0\u8FB9\u7559\u4E86\u4E00\u5904\u53EF\u4EE5\u8BD5\u7528\u7684\u89D2\u843D\u3002" },
  { name: "\u673A\u4F1A", type: "chance", icon: "spark", hint: "\u62BD\u673A\u4F1A\u5361", description: "\u540E\u53F0\u5DE5\u4F5C\u4EBA\u5458\u9012\u6765\u4E00\u5F20\u4E34\u65F6\u901A\u884C\u8BC1\uFF0C\u80CC\u540E\u8FD8\u5199\u4E86\u4E00\u4EF6\u4ECA\u665A\u80FD\u505A\u7684\u5DEE\u4E8B\u3002" },
  { name: "\u4E1D\u7EB1\u66F4\u8863\u5BA4", type: "property", icon: "shirt", price: 155, rent: 37, street: "rose", description: "\u6696\u706F\u7167\u7740\u8BD5\u8863\u955C\uFF0C\u5E18\u540E\u6302\u7740\u7CFB\u8170\u5E26\u7684\u4E1D\u8863\u548C\u4F9B\u5BA2\u4EBA\u6311\u9009\u7684\u8F7B\u7EB1\u3002" },
  { name: "\u6E7F\u6ED1\u8DEF\u6BB5", type: "incident", fate: "injury", icon: "bolt", hint: "\u8DCC\u5012\u540E\u524D\u5F80\u62A4\u7406\u5BA4", description: "\u7A7A\u8C03\u6EF4\u6C34\u79EF\u5728\u77F3\u9636\u62D0\u89D2\uFF0C\u504F\u504F\u662F\u6700\u5BB9\u6613\u8D70\u5FEB\u7684\u90A3\u4E00\u6BB5\u3002" },
  { name: "\u540E\u53F0\u62A4\u7406\u5BA4", type: "hospital", icon: "hospital", hint: "\u4F11\u517B\u671F\u95F4\u505C\u63B7\u3001\u505C\u79DF\uFF0C\u4E5F\u53EF\u8865\u8863", description: "\u6F14\u51FA\u540E\u53F0\u7559\u4E86\u4E00\u6392\u6298\u53E0\u5E8A\u548C\u4E00\u53EA\u9488\u7EBF\u7BB1\u3002\u4F24\u7740\u7684\u4EBA\u5728\u8FD9\u91CC\u4F11\u606F\uFF0C\u6495\u574F\u7684\u8863\u670D\u4E5F\u80FD\u4FEE\u8865\u3002" },
  { name: "\u7F20\u8EAB\u85E4\u623F", type: "property", icon: "diamond", price: 185, rent: 41, street: "teal", description: "\u73BB\u7483\u9876\u4E0B\u6302\u7740\u82B1\u85E4\u79CB\u5343\uFF0C\u85E4\u8513\u6CBF\u7740\u7EF3\u7D22\u5782\u4E0B\uFF0C\u65F6\u4E0D\u65F6\u7ED5\u8FC7\u5EA7\u677F\u3002" },
  { name: "\u547D\u8FD0", type: "fate", icon: "cards", hint: "\u62BD\u547D\u8FD0\u5361", description: "\u8857\u89D2\u7684\u7FFB\u724C\u673A\u521A\u54CD\u4E86\u4E00\u58F0\u3002\u7FFB\u5F00\u4EE5\u540E\uFF0C\u4ECA\u665A\u7684\u597D\u8FD0\u6216\u9EBB\u70E6\u5C31\u8981\u843D\u5230\u4F60\u5934\u4E0A\u3002" },
  { name: "\u7EDB\u5E55\u5199\u771F\u9986", type: "property", icon: "camera", price: 280, rent: 60, street: "rose", description: "\u9152\u7EA2\u8272\u54D1\u5149\u5E55\u5E03\u524D\u53EA\u653E\u4E00\u5F20\u77EE\u51F3\uFF0C\u4E00\u76CF\u67D4\u5149\u706F\u4ECE\u5DE6\u4FA7\u7167\u8FDB\u53D6\u666F\u533A\u3002" },
  { name: "\u7ED2\u69BB\u79C1\u5BA4", type: "property", icon: "key", price: 230, rent: 52, street: "gold", description: "\u539A\u5E18\u91CC\u9762\u662F\u4E00\u5F20\u7EA2\u7ED2\u8F6F\u69BB\u3002\u4F38\u624B\u5C31\u80FD\u62E8\u4F4E\u684C\u4E0A\u7684\u706F\uFF0C\u6D41\u82CF\u5782\u5230\u8F6F\u69BB\u8FB9\u3002" },
  { name: "\u540E\u53F0\u591C\u644A", type: "shop", icon: "tickets", hint: "\u7ECF\u8FC7\u6216\u505C\u7559\u53EF\u8D2D\u4E70\u9053\u5177", description: "\u6563\u573A\u540E\u624D\u652F\u8D77\u7684\u5C0F\u644A\uFF0C\u5356\u62C6\u673A\u5173\u5238\u3001\u6D74\u888D\u548C\u4E34\u65F6\u80FD\u6D3E\u4E0A\u7528\u573A\u7684\u5C0F\u9053\u5177\u3002" },
  { name: "\u673A\u4F1A", type: "chance", icon: "spark", hint: "\u62BD\u673A\u4F1A\u5361", description: "\u7ECF\u7EAA\u4EBA\u9760\u5728\u95E8\u540E\u7B49\u4EBA\uFF0C\u624B\u91CC\u90A3\u5F20\u8282\u76EE\u5355\u4E0A\u8FD8\u6709\u4E00\u4E2A\u6CA1\u586B\u7684\u540D\u5B57\u3002" },
  { name: "\u8033\u8BED\u4F1A\u6240", type: "property", icon: "diamond", price: 240, rent: 55, street: "teal", description: "\u4E8C\u697C\u5C0F\u5EA7\u9760\u8FD1\u8BDD\u7B52\uFF0C\u53EA\u9700\u8D34\u7740\u9EA6\u8BF4\u8BDD\uFF0C\u6700\u9760\u524D\u7684\u542C\u4F17\u5C31\u80FD\u542C\u5F97\u89C1\u3002" },
  { name: "\u5976\u6CB9\u543B\u5496\u5561\u9986", type: "property", icon: "glass", price: 145, rent: 32, street: "gold", description: "\u7A97\u8FB9\u684C\u5B50\u6328\u5F97\u5F88\u8FD1\uFF0C\u62DB\u724C\u5496\u5561\u4E0A\u76D6\u7740\u4E00\u5C42\u539A\u539A\u7684\u9C9C\u5976\u6CB9\u3002" },
  { name: "\u591C\u573A\u5DE1\u67E5", type: "incident", fate: "patrol", icon: "shield", hint: "\u88AB\u53EB\u4F4F\u540E\u524D\u5F80\u98CE\u7EAA\u5BA4", description: "\u8DEF\u53E3\u4E34\u65F6\u8BBE\u4E86\u4E24\u9053\u68C0\u67E5\u724C\u3002\u98CE\u7EAA\u5458\u6B63\u5728\u6328\u4E2A\u6838\u5BF9\u5F53\u665A\u7684\u901A\u884C\u8BB0\u5F55\u3002" },
  { name: "\u516C\u5F00\u821E\u53F0", type: "stage", icon: "mic", hint: "\u53C2\u52A0\u62BC\u8863\u76F2\u9AB0", description: "\u53F0\u4E0B\u56F4\u4E86\u4E00\u5708\u770B\u5BA2\u3002\u4E0A\u53F0\u7684\u4E24\u4EBA\u5404\u62BC\u4E00\u4EF6\u8863\u7269\uFF0C\u4EAE\u9AB0\u540E\u70B9\u6570\u4F4E\u7684\u4E00\u65B9\u8131\u4E0B\u4E00\u4EF6\u3002" },
  { name: "\u871C\u7CD6\u6DF1\u591C\u9910\u8F66", type: "property", icon: "glass", price: 125, rent: 28, street: "gold", description: "\u5F00\u7740\u4FA7\u7A97\u7684\u9910\u8F66\u5356\u6D47\u7CD6\u6D46\u7684\u70ED\u98DF\uFF0C\u5BA2\u4EBA\u559C\u6B22\u5750\u5728\u8F66\u95E8\u8E0F\u677F\u4E0A\u7B49\u51FA\u9910\u3002" },
  { name: "\u673A\u4F1A", type: "chance", icon: "spark", hint: "\u62BD\u673A\u4F1A\u5361", description: "\u4E00\u540D\u8DD1\u573A\u719F\u5BA2\u671D\u4F60\u62DB\u624B\uFF0C\u8BF4\u6709\u4E00\u6869\u77ED\u751F\u610F\u6B63\u7F3A\u4E2A\u4EBA\u63A5\u624B\u3002" },
  { name: "\u5E55\u540E\u8273\u620F\u573A", type: "property", icon: "mic", price: 210, rent: 48, street: "rose", description: "\u4FA7\u5E55\u540E\u7684\u7A84\u9053\u6446\u7740\u6362\u573A\u9053\u5177\u3002\u5E55\u5E03\u4E00\u5F00\uFF0C\u805A\u5149\u5C31\u7167\u5230\u6F14\u5458\u811A\u8FB9\u3002" },
  { name: "\u98CE\u64A9\u5929\u53F0", type: "property", icon: "moon", price: 240, rent: 54, street: "teal", description: "\u94C1\u68AF\u5C3D\u5934\u662F\u8FCE\u98CE\u7684\u5929\u53F0\u3002\u9760\u7740\u680F\u6746\u65F6\uFF0C\u8857\u706F\u4EFF\u4F5B\u5C31\u5728\u811A\u4E0B\u3002" },
  { name: "\u547D\u8FD0", type: "fate", icon: "cards", hint: "\u62BD\u547D\u8FD0\u5361", description: "\u4E00\u4EFD\u76D6\u4E86\u7AE0\u7684\u5355\u5B50\u585E\u5728\u95E8\u7F1D\u91CC\u3002\u662F\u50AC\u7F34\u8FD8\u662F\u7ED3\u4F59\uFF0C\u5F97\u7FFB\u8FC7\u6765\u624D\u770B\u5F97\u6E05\u3002" },
  { name: "\u591C\u573A\u7968\u623F", type: "payout", icon: "coins", hint: "\u505C\u7559\u9886 " + money(45), description: "\u6536\u94F6\u5458\u76D8\u5B8C\u4E86\u4E0A\u4E00\u573A\u7684\u7968\uFF0C\u628A\u7559\u7ED9\u4ECA\u665A\u8DD1\u573A\u4EBA\u7684\u5206\u8D26\u88C5\u8FDB\u5C0F\u4FE1\u5C01\u3002" },
  { name: "\u7EA2\u7ED2\u6D3B\u50CF\u6A71\u7A97", type: "property", icon: "eye", price: 160, rent: 36, street: "rose", description: "\u7A84\u6A71\u7A97\u91CC\u94FA\u4E86\u7EA2\u7ED2\u5730\u6BEF\uFF0C\u6A21\u7279\u53EF\u4EE5\u8D34\u8FD1\u73BB\u7483\u6446\u59FF\u52BF\uFF0C\u9694\u7740\u4E00\u5C42\u7EA2\u5149\u770B\u8857\u4E0A\u3002" },
  { name: "\u673A\u4F1A", type: "chance", icon: "spark", hint: "\u62BD\u673A\u4F1A\u5361", description: "\u7A7A\u684C\u538B\u7740\u4E00\u679A\u5939\u7968\u7684\u7B79\u7801\uFF0C\u6709\u4EBA\u7ED9\u5148\u5750\u4E0B\u7684\u4EBA\u7559\u4E86\u4E00\u4E2A\u63D0\u8BAE\u3002" },
  { name: "\u8D4C\u543B\u53F0\u7403\u5385", type: "property", icon: "eye", price: 180, rent: 43, street: "gold", description: "\u4F4E\u5782\u7684\u9676\u706F\u53EA\u7167\u4EAE\u53F0\u5462\u3002\u7B49\u5F00\u7403\u7684\u4EBA\u5E38\u7AD9\u5728\u7403\u684C\u8FB9\u770B\u5BF9\u624B\u7784\u51C6\u3002" },
  { name: "\u4F1A\u6240\u98CE\u7EAA\u5BA4", type: "police", icon: "shield", hint: "\u7559\u7F6E\u671F\u95F4\u505C\u63B7\u3001\u505C\u79DF\uFF0C\u8BBF\u5BA2\u53EF\u67E5\u62C6\u673A\u5173", description: "\u503C\u591C\u7684\u4EBA\u7167\u7AE0\u67E5\u8BB0\u8FC7\uFF0C\u4E5F\u6536\u5BF9\u8857\u533A\u673A\u5173\u7684\u4E3E\u62A5\u3002\u88AB\u5E26\u6765\u7559\u7F6E\u7684\u4EBA\u5F97\u7B49\u89E3\u7981\u3002" },
  { name: "\u5507\u5370\u9152\u7A96", type: "property", icon: "wine", price: 200, rent: 48, street: "teal", description: "\u6CBF\u6728\u68AF\u4E0B\u5230\u9152\u7A96\u624D\u80FD\u5C1D\u5230\u6876\u91CC\u521A\u8200\u51FA\u7684\u7EA2\u9152\uFF0C\u9152\u6876\u4E4B\u95F4\u7559\u7740\u4E24\u5904\u5750\u5E2D\u3002" },
  { name: "\u6162\u62CD\u5531\u7247\u5BA4", type: "property", icon: "music", price: 145, rent: 35, street: "gold", description: "\u5531\u673A\u653E\u5728\u4E34\u8857\u7A97\u8FB9\uFF0C\u8BD5\u97F3\u67B6\u4E0A\u7684\u8033\u673A\u8FDE\u7740\u4E00\u957F\u622A\u7EBF\uFF0C\u53EF\u4EE5\u6234\u7740\u8D70\u5230\u7A7A\u5730\u968F\u97F3\u4E50\u6447\u6446\u3002" },
  { name: "\u547D\u8FD0", type: "fate", icon: "cards", hint: "\u62BD\u547D\u8FD0\u5361", description: "\u4F20\u5355\u80CC\u9762\u5370\u7740\u4E00\u6B21\u4E34\u65F6\u62BD\u7B7E\uFF0C\u7B7E\u7B52\u5DF2\u7ECF\u9012\u5230\u4F60\u9762\u524D\u3002" },
  { name: "\u96FE\u543B\u6D74\u5ECA", type: "property", icon: "glass", price: 165, rent: 38, street: "teal", description: "\u7A7F\u8FC7\u4E00\u5217\u6D74\u5E18\u624D\u5230\u70ED\u6D74\u533A\uFF0C\u6C34\u6C7D\u5E38\u628A\u5E18\u540E\u7684\u706F\u7F69\u718F\u5F97\u6726\u80E7\u3002" },
  { name: "\u673A\u4F1A", type: "chance", icon: "spark", hint: "\u62BD\u673A\u4F1A\u5361", description: "\u4FA7\u95E8\u7684\u7559\u8A00\u677F\u65B0\u8D34\u4E86\u5F20\u624B\u5199\u5355\uFF0C\u719F\u5BA2\u5148\u770B\u89C1\u5C31\u6709\u673A\u4F1A\u63A5\u4E0B\u3002" },
  { name: "\u900F\u5E55\u8273\u5F71\u53F0", type: "property", icon: "mic", price: 250, rent: 58, street: "gold", description: "\u534A\u900F\u821E\u5E55\u6A2A\u5728\u53F0\u524D\uFF0C\u706F\u4ECE\u4FA7\u9762\u4EAE\u8D77\u65F6\uFF0C\u53F0\u4E0B\u80FD\u770B\u5230\u52A8\u4F5C\u6620\u51FA\u7684\u8F6E\u5ED3\u3002" },
  { name: "\u6DF1\u591C\u516C\u56ED", type: "park", icon: "moon", hint: "\u514D\u8D39\u4F11\u606F", description: "\u957F\u6905\u79BB\u821E\u5385\u548C\u8F66\u58F0\u90FD\u5F88\u8FDC\u3002\u505C\u5728\u8FD9\u91CC\u53EF\u4EE5\u6B47\u811A\uFF0C\u8FD9\u4E00\u683C\u6CA1\u6709\u989D\u5916\u82B1\u8D39\u3002" },
  { name: "\u901A\u5BB5\u5546\u5E97", type: "shop", icon: "tickets", hint: "\u7ECF\u8FC7\u6216\u505C\u7559\u53EF\u8D2D\u4E70\u9053\u5177", description: "\u51B7\u67DC\u65C1\u7684\u5C0F\u8D27\u67B6\u6BCF\u665A\u8865\u8D27\uFF0C\u8DD1\u573A\u7684\u4EBA\u5E38\u6765\u8FD9\u91CC\u8865\u62C6\u673A\u5173\u5238\u548C\u5907\u7528\u9053\u5177\u3002" },
  { name: "\u82B1\u6D74\u60C5\u5BA4", type: "property", icon: "spark", price: 135, rent: 30, street: "teal", description: "\u6D74\u6C60\u56DB\u5468\u5806\u7740\u9C9C\u82B1\uFF0C\u5B88\u573A\u4EBA\u4F1A\u5728\u6C34\u9762\u94FA\u4E00\u5C42\u82B1\u74E3\uFF0C\u6C60\u6CBF\u5BBD\u5F97\u80FD\u5750\u4E0B\u3002" }
];
var propertyPhotography = {
  1: [
    "\u89D2\u8272\u4FA7\u5750\u5728\u7EFF\u73BB\u7483\u5427\u53F0\u8FB9\uFF0C\u5C06\u51B0\u5757\u4ECE\u5507\u8FB9\u6ED1\u5230\u9501\u9AA8\u3002\u51B0\u6C34\u987A\u7740\u80F8\u53E3\u5411\u4E0B\uFF0C\u5979\u7F29\u4E86\u4E00\u4E0B\u80A9\uFF0C\u62AC\u773C\u51B2\u955C\u5934\u7B11\u3002",
    "\u6CBF\u5427\u53F0\u4FA7\u62CD\uFF0C\u53D6\u8138\u3001\u624B\u548C\u6C34\u73E0\u843D\u4E0B\u7684\u4F4D\u7F6E\u3002"
  ],
  3: [
    "\u89D2\u8272\u8DEA\u5750\u5728\u5E8A\u6CBF\uFF0C\u89E3\u5F00\u7F20\u5728\u8170\u95F4\u7684\u6D74\u5DFE\u3002\u5979\u63A2\u8EAB\u53BB\u62C9\u5E8A\u5E18\uFF0C\u62E8\u5F00\u6E7F\u53D1\u56DE\u671B\uFF0C\u5E8A\u5934\u6696\u706F\u7167\u51FA\u80A9\u80CC\u4E0A\u7684\u6C34\u73E0\u3002",
    "\u4ECE\u5E8A\u5C3E\u659C\u62CD\uFF0C\u53D6\u56DE\u671B\u7684\u8138\u3001\u8170\u95F4\u6D74\u5DFE\u548C\u8DEA\u59FF\u3002"
  ],
  5: [
    "\u89D2\u8272\u63E1\u4F4F\u821E\u6746\u8F6C\u8FC7\u534A\u5708\uFF0C\u62AC\u8D77\u4E00\u6761\u817F\u52FE\u4F4F\u6746\u8EAB\uFF0C\u8170\u80CC\u540E\u4EF0\u3002\u5979\u7B11\u7740\u5782\u773C\u770B\u5411\u53F0\u4E0B\uFF0C\u7EA2\u706F\u626B\u8FC7\u8EAB\u4F53\u3002",
    "\u4ECE\u53F0\u6CBF\u4EF0\u62CD\u5168\u8EAB\uFF0C\u62CD\u5230\u63E1\u6746\u7684\u624B\u4E0E\u53CC\u811A\u3002"
  ],
  6: [
    "\u89D2\u8272\u9760\u5728\u78E8\u7802\u73BB\u7483\u4E0A\u8BD5\u7528\u5C0F\u578B\u9707\u52A8\u73A9\u5177\u3002\u73A9\u5177\u78B0\u5230\u5927\u817F\u5185\u4FA7\u65F6\uFF0C\u5979\u819D\u76D6\u4E00\u7F29\uFF0C\u53E6\u4E00\u53EA\u624B\u6491\u4F4F\u67DC\u53F0\uFF0C\u54AC\u7740\u5634\u5507\u5077\u770B\u955C\u5934\u3002",
    "\u4ECE\u67DC\u53F0\u4E00\u7AEF\u53D6\u4FA7\u9762\u4E2D\u666F\uFF0C\u4FDD\u7559\u8868\u60C5\u548C\u53CC\u624B\u3002"
  ],
  8: [
    "\u89D2\u8272\u7AD9\u5728\u8BD5\u8863\u955C\u524D\uFF0C\u6162\u6162\u62BD\u5F00\u8170\u95F4\u7684\u4E1D\u5E26\u3002\u5979\u62E2\u7740\u6ED1\u4E0B\u7684\u8863\u6599\u4FA7\u8EAB\u770B\u955C\u5B50\uFF0C\u8138\u6BD4\u8BD5\u8863\u706F\u6620\u51FA\u7684\u7EA2\u5E18\u8FD8\u7EA2\u3002",
    "\u4ECE\u534A\u5F00\u7684\u5E18\u8FB9\u5E73\u89C6\uFF0C\u53D6\u955C\u4E2D\u4FA7\u8EAB\u548C\u62C9\u5E26\u52A8\u4F5C\u3002"
  ],
  11: [
    "\u89D2\u8272\u5750\u4E0A\u82B1\u85E4\u79CB\u5343\uFF0C\u85E4\u8513\u7ED5\u4F4F\u8170\u4FA7\uFF0C\u8F7B\u8F7B\u62AC\u8D77\u5979\u7684\u4E00\u8FB9\u819D\u76D6\u3002\u5979\u6525\u7D27\u7EF3\u7D22\uFF0C\u4F4E\u5934\u770B\u82B1\u85E4\u6CBF\u817F\u79FB\u52A8\uFF0C\u9732\u51FA\u60CA\u8BB6\u7684\u8868\u60C5\u3002",
    "\u4ECE\u82B1\u67B6\u95F4\u659C\u4E0A\u65B9\u53D6\u666F\uFF0C\u62CD\u5230\u8138\u3001\u8170\u548C\u88AB\u6258\u8D77\u7684\u817F\u3002"
  ],
  13: [
    "\u89D2\u8272\u5750\u5728\u77EE\u51F3\u8FB9\u7F18\uFF0C\u53CC\u819D\u5FAE\u5206\uFF0C\u4E00\u624B\u6276\u4F4F\u51F3\u6CBF\uFF0C\u53E6\u4E00\u624B\u6CBF\u5927\u817F\u5185\u4FA7\u7F13\u7F13\u4E0A\u79FB\u3002\u5979\u7565\u5FAE\u524D\u503E\uFF0C\u76F4\u89C6\u955C\u5934\uFF0C\u5634\u89D2\u5E26\u7B11\u3002\u6696\u8272\u67D4\u5149\u4ECE\u5DE6\u4FA7\u7167\u6765\uFF0C\u8EAB\u540E\u5782\u7740\u4E00\u5E45\u54D1\u5149\u9152\u7EA2\u5E55\u5E03\u3002",
    "\u4ECE\u6B63\u9762\u504F\u5DE6\u5E73\u62CD\uFF0C\u4ECE\u5934\u9876\u53D6\u5230\u819D\u76D6\uFF0C\u53CC\u624B\u548C\u8868\u60C5\u90FD\u6E05\u6670\u5165\u955C\u3002"
  ],
  14: [
    "\u89D2\u8272\u534A\u8EBA\u5728\u7EA2\u7ED2\u8F6F\u69BB\u4E0A\uFF0C\u5C06\u4E00\u622A\u6D41\u82CF\u4ECE\u9888\u4FA7\u62D6\u8FC7\u80F8\u53E3\u3002\u5979\u7B11\u7740\u6536\u62E2\u4E00\u8FB9\u819D\u76D6\uFF0C\u4F38\u624B\u62E8\u4F4E\u684C\u8FB9\u7684\u706F\u3002",
    "\u4ECE\u8F6F\u69BB\u4FA7\u9762\u6A2A\u62CD\uFF0C\u53D6\u8138\u3001\u6D41\u82CF\u548C\u66F2\u8D77\u7684\u819D\u3002"
  ],
  17: [
    "\u89D2\u8272\u628A\u8BDD\u7B52\u62C9\u5230\u5507\u8FB9\uFF0C\u4FEF\u8EAB\u5411\u955C\u5934\u4F4E\u8BED\uFF0C\u7A7A\u7740\u7684\u624B\u6CBF\u9879\u5708\u6ED1\u5230\u9888\u4FA7\u3002\u5979\u8BF4\u5B8C\u505C\u4E0B\u6765\uFF0C\u772F\u8D77\u773C\u7B49\u5BF9\u65B9\u56DE\u5E94\u3002",
    "\u8BDD\u7B52\u65C1\u8FD1\u666F\uFF0C\u53D6\u773C\u775B\u3001\u5634\u5507\u548C\u9888\u4FA7\u7684\u624B\u3002"
  ],
  18: [
    "\u89D2\u8272\u8200\u8D77\u4E00\u5319\u5976\u6CB9\u9001\u5230\u5634\u8FB9\uFF0C\u6545\u610F\u5728\u5507\u89D2\u7559\u4E0B\u4E00\u70B9\u3002\u5979\u4E00\u624B\u6491\u7740\u7A97\u8FB9\u684C\u9762\uFF0C\u4FEF\u8EAB\u8214\u6389\u5976\u6CB9\uFF0C\u773C\u775B\u59CB\u7EC8\u770B\u7740\u955C\u5934\u3002",
    "\u4ECE\u7A97\u8FB9\u684C\u9762\u5E73\u62CD\uFF0C\u53D6\u8138\u3001\u80A9\u548C\u6301\u5319\u7684\u624B\u3002"
  ],
  21: [
    "\u7CD6\u6D46\u4ECE\u89D2\u8272\u7684\u6307\u5C16\u6EF4\u5230\u5927\u817F\u4E0A\u3002\u5979\u5750\u5728\u9910\u8F66\u8E0F\u677F\u4E0A\u5F2F\u8170\u64E6\u62ED\uFF0C\u62AC\u773C\u53D1\u73B0\u955C\u5934\uFF0C\u7B11\u7740\u5C06\u53E6\u4E00\u6839\u6CBE\u4E86\u7CD6\u6D46\u7684\u624B\u6307\u542B\u8FDB\u5634\u91CC\u3002",
    "\u4ECE\u8E0F\u677F\u5916\u4FA7\u659C\u62CD\uFF0C\u53D6\u624B\u6307\u3001\u8868\u60C5\u548C\u5927\u817F\u3002"
  ],
  23: [
    "\u89D2\u8272\u7AD9\u5728\u5E55\u8FB9\u5C06\u62AB\u7EB1\u4ECE\u80A9\u5934\u653E\u4E0B\uFF0C\u8FC8\u4E00\u6B65\u8DE8\u8FDB\u805A\u5149\u91CC\u3002\u5979\u56DE\u5934\u770B\u843D\u4E0B\u7684\u7EB1\uFF0C\u5634\u89D2\u5E26\u7B11\uFF0C\u4E00\u53EA\u624B\u8FD8\u642D\u5728\u7EF3\u6263\u4E0A\u3002",
    "\u4ECE\u4FA7\u5E55\u62CD\u659C\u5411\u5168\u8EAB\uFF0C\u6536\u8FDB\u62AB\u7EB1\u843D\u5730\u7684\u77AC\u95F4\u3002"
  ],
  24: [
    "\u591C\u98CE\u6380\u8D77\u89D2\u8272\u8170\u95F4\u7684\u8F7B\u7EB1\u3002\u5979\u6276\u4F4F\u680F\u6746\uFF0C\u6025\u5FD9\u56DE\u624B\u6309\u4F4F\u5E03\u6599\uFF0C\u968F\u540E\u7EA2\u7740\u8138\u56DE\u671B\uFF0C\u8857\u706F\u6620\u4EAE\u5979\u7684\u4FA7\u8138\u3002",
    "\u4ECE\u680F\u6746\u5185\u4FA7\u62CD\u4E09\u5206\u4E4B\u56DB\u80CC\u9762\uFF0C\u53D6\u56DE\u671B\u548C\u6309\u5E03\u52A8\u4F5C\u3002"
  ],
  27: [
    "\u89D2\u8272\u4E3B\u52A8\u8D34\u8FD1\u6A71\u7A97\u6446\u51FA\u5C55\u793A\u59FF\u52BF\uFF0C\u66F2\u819D\u538B\u8FD1\u73BB\u7483\u3002\u5979\u5728\u73BB\u7483\u4E0A\u5475\u51FA\u4E00\u56E2\u96FE\uFF0C\u6307\u5C16\u5212\u8FC7\u96FE\u6C14\uFF0C\u9694\u7740\u7EA2\u5149\u76F4\u89C6\u955C\u5934\u3002",
    "\u4ECE\u6A71\u7A97\u5916\u6B63\u9762\u53D6\u666F\uFF0C\u4FDD\u7559\u73BB\u7483\u4E0A\u7684\u624B\u548C\u66F2\u819D\u3002"
  ],
  29: [
    "\u89D2\u8272\u4FEF\u8EAB\u8D34\u8FD1\u7403\u684C\uFF0C\u63E1\u6746\u7784\u51C6\u65F6\u6545\u610F\u62AC\u9AD8\u4E00\u4FA7\u80EF\u3002\u5979\u5728\u51FA\u6746\u524D\u505C\u4F4F\uFF0C\u62AC\u773C\u6311\u7709\uFF0C\u9732\u51FA\u9080\u8BF7\u5BF9\u65B9\u9760\u8FD1\u7684\u7B11\u3002",
    "\u6CBF\u53F0\u5462\u4FA7\u62CD\uFF0C\u53D6\u6301\u6746\u3001\u8D34\u684C\u59FF\u52BF\u548C\u62AC\u773C\u3002"
  ],
  31: [
    "\u7EA2\u9152\u6D12\u5230\u89D2\u8272\u7684\u9501\u9AA8\u4E0B\u65B9\u3002\u5979\u5750\u5728\u9152\u6876\u8FB9\uFF0C\u4EF0\u8D77\u4E0B\u5DF4\u7528\u6307\u8179\u62B9\u53BB\u9152\u8FF9\uFF0C\u518D\u628A\u67D3\u7EA2\u7684\u6307\u5C16\u9001\u5230\u5507\u8FB9\u3002",
    "\u4ECE\u9152\u6876\u65C1\u53D6\u534A\u8EAB\uFF0C\u62CD\u5230\u5507\u3001\u6E7F\u75D5\u548C\u624B\u3002"
  ],
  32: [
    "\u89D2\u8272\u6234\u7740\u8033\u673A\u968F\u9F13\u70B9\u6162\u6162\u8F6C\u80EF\uFF0C\u987A\u624B\u5C06\u5782\u843D\u7684\u8033\u673A\u7EBF\u4ECE\u80F8\u524D\u62E8\u5F00\u3002\u5979\u95ED\u773C\u8F7B\u5598\uFF0C\u7A97\u5916\u9713\u8679\u5728\u5531\u7247\u4E0A\u8F6C\u52A8\u3002",
    "\u4ECE\u5531\u673A\u4E00\u7AEF\u4FA7\u62CD\uFF0C\u53D6\u4E0A\u8EAB\u3001\u624B\u548C\u8F6C\u80EF\u52A8\u4F5C\u3002"
  ],
  34: [
    "\u89D2\u8272\u62E8\u5F00\u6D74\u5E18\u8D70\u8FDB\u70ED\u96FE\uFF0C\u62AC\u624B\u7EDE\u8D77\u6E7F\u53D1\u3002\u5979\u4FA7\u8EAB\u5C06\u6C34\u73E0\u4ECE\u817F\u4E0A\u62C2\u53BB\uFF0C\u518D\u56DE\u5934\u62BF\u5634\u4E00\u7B11\u3002",
    "\u4ECE\u6D74\u5E18\u5185\u4FA7\u62CD\u4E2D\u666F\uFF0C\u53D6\u56DE\u671B\u3001\u62AC\u624B\u548C\u817F\u90E8\u52A8\u4F5C\u3002"
  ],
  36: [
    "\u89D2\u8272\u80CC\u8EAB\u4E3E\u8D77\u53CC\u624B\uFF0C\u8D34\u7740\u900F\u5149\u5E55\u6162\u6162\u4F38\u5C55\u8EAB\u4F53\u3002\u5979\u4ECE\u80A9\u4E0A\u56DE\u671B\uFF0C\u821E\u53F0\u706F\u6CBF\u80CC\u90E8\u79FB\u52A8\uFF0C\u5979\u62AC\u8D77\u4E00\u53EA\u811A\u5C16\u3002",
    "\u4ECE\u5E55\u4FA7\u6A2A\u62CD\u5168\u8EAB\uFF0C\u8BA9\u8F6E\u5ED3\u548C\u56DE\u671B\u7684\u4FA7\u8138\u540C\u65F6\u53EF\u89C1\u3002"
  ],
  39: [
    "\u89D2\u8272\u5750\u5728\u94FA\u6EE1\u82B1\u74E3\u7684\u6D74\u6C60\u8FB9\uFF0C\u634F\u8D77\u4E00\u7247\u82B1\u74E3\u6CBF\u80A9\u5934\u5411\u4E0B\u6ED1\u3002\u5979\u6536\u8D77\u4E00\u6761\u817F\uFF0C\u8138\u988A\u5FAE\u7EA2\uFF0C\u4EF0\u5934\u5BF9\u7740\u955C\u5934\u7B11\u3002",
    "\u4ECE\u6C60\u6CBF\u659C\u4FEF\u62CD\uFF0C\u53D6\u4EF0\u8D77\u7684\u8138\u3001\u62FF\u82B1\u74E3\u7684\u624B\u548C\u819D\u3002"
  ]
};
var PROPERTY_CARDS = Object.fromEntries(Object.entries(propertyPhotography).map(([id, [photoPrompt, framing]]) => [id, { ...BOARD[id], photoPrompt, photoCoverage: { default: framing } }]));
var isCustomProperty = (id) => /^property-[1-9]\d{0,5}$/.test(id);
function propertyCardAt(settings, id) {
  const card = Object.hasOwn(PROPERTY_CARDS, id) ? PROPERTY_CARDS[id] : null;
  const entries = settings?.propertyCards;
  const changes = entries && Object.hasOwn(entries, id) ? entries[id] : null;
  if (!card && changes && isCustomProperty(id)) return { type: "property", icon: "door", ...changes };
  return card && changes ? { ...card, ...changes, photoCoverage: { ...card.photoCoverage, ...changes.photoCoverage } } : card;
}
var tileAt = (state, position) => {
  const index = state.boardOrder?.[position] ?? position;
  const tile = state.settings?.specialTiles?.[index] ?? propertyCardAt(state.settings, index) ?? BOARD[index];
  if (tile?.type === "start" && state.settings?.startBonus !== void 0 && state.settings.startBonus !== START_BONUS) {
    return { ...tile, hint: "\u7ECF\u8FC7\u9886 " + money(state.settings.startBonus) };
  }
  return tile;
};
var RIVAL_SEATS = ["lan", "fei", "rin"];
var ITEMS = {
  inspect: { name: "\u62C6\u673A\u5173\u5238", price: 50, icon: "scan", category: "defense", description: "\u6D88\u8017\u4E00\u5F20\u5238\u62C6\u6389\u6B64\u683C\u7684\u4E00\u5904\u673A\u5173\u6216\u9677\u9631\uFF0C\u518D\u7EE7\u7EED\u5904\u7406\u843D\u70B9\u3002" },
  robe: { name: "\u5907\u7528\u6D74\u888D", price: 45, icon: "shirt", category: "defense", description: "\u4ED8\u79DF\u65F6\u6321\u4E0B\u4E00\u6B21\u7A83\u8863\u673A\u5173\uFF0C\u4E5F\u80FD\u81EA\u52A8\u6321\u4E0B\u7ECA\u8863\u7EBF\u3002" },
  remote: { name: "\u9065\u63A7\u9707\u52A8\u5668", price: 55, icon: "radio", category: "defense", description: "\u53CC\u65B9\u63B7\u9AB0\u540E\u4EAE\u9AB0\u524D\u4F7F\u7528\uFF0C\u76F4\u63A5\u8D62\u4E0B\u8FD9\u573A\u76F2\u9AB0\u3002\u540C\u573A\u53EA\u751F\u6548\u4E00\u6B21\u3002" },
  clip: { name: "\u987A\u624B\u5939", price: 20, icon: "coins", category: "nearby", description: "\u5411\u540C\u683C\u4E00\u4F4D\u5BF9\u624B\u62FF\u8D70\u6700\u591A $35\uFF0C\u4EE5\u5BF9\u65B9\u624B\u5934\u73B0\u91D1\u4E3A\u9650\u3002" },
  hook: { name: "\u795E\u4E4B\u624B", price: 28, icon: "shirt", category: "nearby", description: "\u76F4\u63A5\u53D6\u8D70\u540C\u683C\u5BF9\u624B\u6700\u5916\u5C42\u7684\u4E00\u4EF6\u8863\u7269\u3002\u539F\u4E3B\u53EF\u6309\u5F53\u7968\u4E0A\u7684\u4EF7\u683C\u8D4E\u56DE\u3002" },
  snare: { name: "\u96F6\u94B1\u7ECA\u6263", price: 30, icon: "lock", category: "trap", description: "\u653E\u5728\u5F53\u524D\u683C\u3002\u4E0B\u4E00\u4F4D\u505C\u5728\u8FD9\u91CC\u7684\u5BF9\u624B\u5411\u4F60\u8F6C\u6700\u591A $45\uFF0C\u4EE5\u5BF9\u65B9\u624B\u5934\u73B0\u91D1\u4E3A\u9650\u3002" },
  tripwire: { name: "\u7ECA\u8863\u7EBF", price: 28, icon: "bolt", category: "trap", description: "\u653E\u5728\u5F53\u524D\u683C\u3002\u4E0B\u4E00\u4F4D\u505C\u5728\u8FD9\u91CC\u7684\u5BF9\u624B\u6389\u843D\u4E00\u4EF6\u5916\u5C42\u8863\u7269\uFF0C\u7531\u4F60\u6301\u6709\uFF0C\u539F\u4E3B\u53EF\u6309\u57FA\u7840\u4EF7\u8D4E\u56DE\u3002\u5907\u7528\u6D74\u888D\u53EF\u6321\u3002" },
  pass: { name: "\u8FD1\u8DEF\u901A\u884C\u8BC1", price: 22, icon: "fast", category: "self", description: "\u4E0B\u6B21\u63B7\u9AB0\u524D\u8FDB\u6B65\u6570\u52A0 2\uFF0C\u6295\u51FA 6 \u70B9\u4ECD\u7136\u52A0\u63B7\u4E00\u6B21\u3002" },
  patch: { name: "\u8865\u8863\u5305", price: 22, icon: "hospital", category: "self", description: "\u4FEE\u8865\u4E00\u4EF6\u5DF2\u635F\u5931\u3001\u4ECD\u53EF\u4FEE\u8865\u7684\u8863\u7269\u3002\u5DF2\u51FA\u5F53\u7684\u8863\u7269\u9700\u8981\u8D4E\u56DE\u3002" },
  coupon: { name: "\u6298\u79DF\u5238", price: 25, icon: "tickets", category: "self", description: "\u4E0B\u6B21\u4ED8\u79DF\u65F6\u51CF\u514D\u5F53\u671F\u79DF\u91D1\u7684 25%\uFF0C\u51CF\u514D\u989D\u5411\u4E0A\u53D6\u6574\uFF0C\u62D2\u62CD\u8D39\u53E6\u8BA1\u3002" },
  fixedDie: { name: "\u9065\u63A7\u9AB0\u5B50", price: 65, icon: "dice", category: "self", description: "\u6307\u5B9A\u81EA\u5DF1\u4E0B\u4E00\u6B21\u79FB\u52A8\u6295\u63B7\u4E3A 1 \u81F3 6 \u70B9\u3002" },
  doubleDie: { name: "\u53CC\u6301\u9AB0\u5B50", price: 45, icon: "dice", category: "self", description: "\u4E0B\u4E00\u6B21\u79FB\u52A8\u6295\u4E24\u9897\u9AB0\u5B50\uFF0C\u6309\u5408\u8BA1\u70B9\u6570\u524D\u8FDB\u3002" },
  fakeDie: { name: "\u5047\u9AB0\u5B50", price: 65, icon: "dice", category: "target", description: "\u9009\u4E00\u4F4D\u5BF9\u624B\uFF0C\u5176\u63A5\u4E0B\u6765\u4E24\u6B21\u79FB\u52A8\u6295\u63B7\u5404\u4E3A 1 \u81F3 3 \u70B9\u3002\u88AB\u9650\u5236\u7684\u79FB\u52A8\u9AB0\u9053\u5177\u987A\u5EF6\u3002" },
  exemption: { name: "\u514D\u8D23\u5361", price: 35, icon: "shield", category: "defense", description: "\u56E0\u4E8B\u4EF6\u5373\u5C06\u8FDB\u5165\u98CE\u7EAA\u5BA4\u65F6\u81EA\u52A8\u6D88\u8017\u4E00\u5F20\uFF0C\u7559\u5728\u89E6\u53D1\u683C\u3002" },
  medical: { name: "\u533B\u7597\u5305", price: 35, icon: "hospital", category: "defense", description: "\u56E0\u4E8B\u4EF6\u5373\u5C06\u8FDB\u5165\u62A4\u7406\u5BA4\u65F6\u81EA\u52A8\u6D88\u8017\u4E00\u4E2A\uFF0C\u7559\u5728\u89E6\u53D1\u683C\u3002" },
  aphrodisiac: { name: "\u5A9A\u836F", price: 65, icon: "spark", category: "nearby", description: "\u5BF9\u540C\u683C\u5BF9\u624B\u4F7F\u7528\u3002\u5BF9\u65B9\u4E0B\u6B21\u5E38\u89C4\u56DE\u5408\u89E6\u53D1\u81EA\u6170\u4E8B\u4EF6\u5E76\u8DF3\u8FC7\u884C\u52A8\uFF0C\u76F8\u518C\u6536\u5F55\u4E00\u5F20\u7167\u7247\u3002" },
  camera: { name: "\u7167\u76F8\u673A", price: 95, icon: "camera", category: "nearby", description: "\u7ED9\u540C\u683C\u5BF9\u624B\u62CD\u4E00\u5F20\u8D70\u5149\u7167\uFF0C\u91C7\u7528\u5F53\u524D\u5730\u5757\u63D0\u793A\u8BCD\u3002\u76F8\u673A\u53EF\u4FDD\u7559\uFF0C\u5360\u7528\u5F53\u591C\u4E3B\u52A8\u9053\u5177\u989D\u5EA6\u3002" }
};
var LOOKS = { signature: "\u89D2\u8272\u5E38\u670D", noir: "\u9ED1\u857E\u4E1D", rouge: "\u7EA2\u7F0E\u793C\u670D" };
var CONFINEMENT_POSES = ["suspended", "seated", "side-kneel", "side-recline", "leaning"];
function rule(condition, message) {
  if (!condition) throw new Error(message);
}
var TITLE = "\u8272\u6B32\u5784\u65AD";
var SEATS = [PLAYER, ...RIVAL_SEATS];
var LEVELS = ["\u5168\u7A7F", "\u5185\u886C", "\u5185\u8863", "\u5185\u88E4", "\u534A\u88F8", "\u5168\u88F8"];
var PIECES = ["\u4E0A\u88C5", "\u4E0B\u88C5", "\u80F8\u7F69", "\u5185\u88E4", "\u906E\u8EAB\u5E03"];
var LEVEL_TEXT = ["\u5168\u5957\u51FA\u5E2D\u670D\u88C5", "\u8131\u53BB\u4E0A\u88C5\uFF0C\u4FDD\u7559\u4E0B\u88C5\u548C\u5185\u886C", "\u8131\u53BB\u4E0A\u4E0B\u88C5\uFF0C\u4FDD\u7559\u80F8\u7F69\u4E0E\u5185\u88E4", "\u4EC5\u7A7F\u5185\u88E4", "\u4EC5\u4F59\u51E0\u7247\u5E03\u906E\u8EAB", "\u8EAB\u4E0A\u6CA1\u6709\u8863\u7269"];
var playerWardrobe = {
  pieces: [PIECES[0], PIECES[1], "\u5185\u642D\u80CC\u5FC3", ...PIECES.slice(3)],
  levels: [...LEVELS.slice(0, 2), "\u80CC\u5FC3\u4E0E\u5185\u88E4", ...LEVELS.slice(3)],
  descriptions: [LEVEL_TEXT[0], "\u8131\u53BB\u4E0A\u88C5\uFF0C\u4FDD\u7559\u4E0B\u88C5\u3001\u5185\u642D\u80CC\u5FC3\u548C\u5185\u88E4", "\u8131\u53BB\u4E0A\u4E0B\u88C5\uFF0C\u4FDD\u7559\u5185\u642D\u80CC\u5FC3\u548C\u5185\u88E4", ...LEVEL_TEXT.slice(3)]
};
var HOUSE = "bank";

// web/table-chat.js
function validTableSticker(sticker) {
  if (typeof sticker?.key !== "string" || !sticker.key.trim() || sticker.key.length > 60 || typeof sticker.url !== "string" || sticker.url.length > 512 || !sticker.url.startsWith("/images/emoji/")) return false;
  try {
    const file = decodeURIComponent(sticker.url.slice("/images/emoji/".length));
    return /^[^/\\%?#"<>\x00-\x1f\x7f]+\.(png|webp|avif|jpe?g|gif)$/i.test(file);
  } catch {
    return false;
  }
}

// src/stickers.mjs
function stickerPath(value) {
  if (typeof value !== "string" || !value.startsWith("/images/emoji/")) return null;
  const filename = value.slice("/images/emoji/".length);
  let decoded;
  try {
    decoded = decodeURIComponent(filename);
  } catch {
    return null;
  }
  if (!/^[^/\\%?#:"'<>\u0000-\u001f\u007f]+\.(png|avif|webp|jpe?g|gif)$/i.test(decoded)) return null;
  return "/images/emoji/" + encodeURIComponent(decoded);
}
async function readStickerPacks(port, roster) {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("\u90BB\u820D\u8868\u60C5\u63A5\u53E3\u4E0D\u53EF\u7528");
  const base = "http://127.0.0.1:" + port;
  const signal = AbortSignal.timeout(1e4);
  async function read(path2) {
    const response = await fetch(base + path2, { signal, redirect: "error" });
    if (!response.ok) throw new Error("\u90BB\u820D\u8868\u60C5\u63A5\u53E3\u4E0D\u53EF\u7528");
    return response.json();
  }
  const [{ keys }, { sets, emojis }] = await Promise.all([
    read("/api/characters/emoji/categories"),
    read("/api/characters/emoji/overview")
  ]);
  if (!Array.isArray(keys) || !keys.length || !Array.isArray(sets) || !Array.isArray(emojis)) {
    throw new Error("\u90BB\u820D\u8868\u60C5\u63A5\u53E3\u8FD4\u56DE\u683C\u5F0F\u65E0\u6548");
  }
  const categories = new Set(keys);
  const total = categories.size;
  const packs = new Map(roster.filter(({ id }) => Number.isSafeInteger(id) && id > 0).map(({ id }) => [id, /* @__PURE__ */ new Map()]));
  for (const set of sets) {
    packs.get(set.character_id)?.set(set.id, { active: set.is_active === 1, images: /* @__PURE__ */ new Map() });
  }
  const byURL = /* @__PURE__ */ new Map();
  for (const row of emojis) {
    const pack = packs.get(row.character_id)?.get(row.set_id);
    if (!pack || row.status !== "done" || !categories.has(row.emoji_key)) continue;
    const url = stickerPath(row.image_path);
    if (!url) continue;
    if (!byURL.has(url)) byURL.set(url, []);
    byURL.get(url).push({ images: pack.images, key: row.emoji_key });
  }
  const urls = [...byURL.keys()];
  for (let start = 0; start < urls.length; start += 16) {
    await Promise.all(urls.slice(start, start + 16).map(async (url) => {
      const response = await fetch(base + url, { method: "HEAD", signal, redirect: "manual" });
      if (!response.ok || !response.headers.get("content-type")?.startsWith("image/")) return;
      for (const { images, key } of byURL.get(url)) images.set(key, url);
    }));
  }
  const characters = Object.fromEntries([...packs].map(([id, bySet]) => {
    const combined = /* @__PURE__ */ new Map();
    let done = 0, activeDone = 0;
    for (const { active, images } of bySet.values()) {
      done = Math.max(done, images.size);
      if (!active) continue;
      activeDone = Math.max(activeDone, images.size);
      for (const [key, url] of images) if (!combined.has(key)) combined.set(key, url);
    }
    const stickers = [...categories].map((key) => ({ key, url: combined.get(key) })).filter(validTableSticker);
    return [id, { stickers, done, activeDone, complete: done === total }];
  }));
  return { total, characters };
}

// web/scene-poses.js
var DEFAULT_SCENE_POSE = "missionary_pov";
var CUSTOM_SCENE_DESCRIPTION_LIMIT = 200;
var SCENE_RENDER_VERSION = 4;
var sceneRenderVersion = (job) => [3, SCENE_RENDER_VERSION].includes(job?.sceneRenderVersion) ? job.sceneRenderVersion : 2;
var SCENE_POSES = {
  missionary_pov: {
    label: "\u6B63\u9762\u4FEF\u89C6",
    tags: ["missionary", "on back", "spread legs"],
    climax: ["creampie", "cum"],
    camera: "The viewer looks down at the partner. She lies on her back on the booth bench with bent, parted knees. Frame her face and waist in the same shot.",
    negative: ["view from behind", "standing pose", "subject on top"]
  },
  doggystyle_pov: {
    label: "\u540E\u5165\u4FEF\u89C6",
    tags: ["doggystyle", "all fours", "sex from behind"],
    climax: ["creampie", "cum"],
    camera: "The viewer looks down from behind the kneeling partner. She supports her weight on her hands and knees on the booth bench. Her face may be seen over one shoulder.",
    negative: ["lying on back", "frontal camera", "subject on top"]
  },
  cowgirl_pov: {
    label: "\u9A91\u4E58\u4EF0\u89C6",
    tags: ["cowgirl position", "straddling", "from below", "facing viewer"],
    climax: ["creampie", "cum"],
    camera: "The viewer is reclining on the booth bench. She straddles the viewer above the lens, facing the lens and looking down toward it. Use a low upward angle from the viewer\u2019s eye line.",
    negative: ["view from above", "back turned", "subject beneath viewer"]
  },
  spooning_pov: {
    label: "\u4FA7\u4F4D\u62AC\u817F",
    tags: ["spooning", "lying on side", "one leg raised", "sex from behind"],
    climax: ["creampie", "cum"],
    camera: "The eye line is close behind the side-lying partner\u2019s shoulder. Show both subjects lying along the booth bench with the partner\u2019s upper leg raised. Keep the camera close to the viewer\u2019s chest.",
    negative: ["standing pose", "lying on back", "frontal camera"]
  },
  standing_pov: {
    label: "\u7AD9\u7ACB\u540E\u5165",
    tags: ["standing sex", "bent over", "against wall", "sex from behind"],
    climax: ["creampie", "cum"],
    camera: "The viewer is standing behind the partner. She remains on her feet, leaning forward on the booth wall or table edge. Keep the vertical relationship clear in a landscape frame.",
    negative: ["lying down", "kneeling", "frontal camera"]
  },
  reverse_cowgirl_pov: {
    label: "\u80CC\u5BF9\u9A91\u4E58",
    tags: ["reverse cowgirl", "straddling", "back turned", "looking back", "from below"],
    climax: ["creampie", "cum"],
    camera: "The viewer reclines on the booth bench looking up. She straddles the viewer facing away, with her back dominant in the frame and her face turned slightly over one shoulder.",
    negative: ["view from above", "torso facing viewer", "subject beneath viewer"]
  }
};
var SCENE_POSE_KEYS = Object.keys(SCENE_POSES);
var nonInsert = ["sex", "penetration", "vaginal", "creampie"];
var CUSTOM_POSE_KINDS = {
  solo: {
    label: "\u5355\u4EBA\xB7\u81EA\u6170\xB7\u81EA\u62CD",
    require: ["solo"],
    forbid: ["1boy", "faceless male", "male", "penis", "sex", "penetration", "creampie", "2girls", "yuri"],
    climax: ["orgasm"],
    negative: ["1boy", "male", "multiple boys", "penis", "faceless male"]
  },
  insert: { label: "\u63D2\u5165\u7C7B", require: ["sex", "penetration"], forbid: [] },
  oral: { label: "\u53E3\u4EA4\u7C7B", require: ["fellatio", "oral"], forbid: [...nonInsert, "penis"], negative: ["2girls", "yuri", "girl licking girl"] },
  hand: { label: "\u624B\u4EA4\u7C7B", require: ["handjob"], forbid: nonInsert },
  foot: { label: "\u8DB3\u4EA4\u7C7B", require: ["footjob"], forbid: nonInsert },
  breast: { label: "\u80F8\u4EA4\u7C7B", require: ["paizuri"], forbid: nonInsert },
  other: { label: "\u5176\u4ED6\uFF0F\u975E\u63D2\u5165", require: [], forbid: ["penetration", "vaginal", "creampie"] }
};
var identityTags = /^(?:\d+\s*(?:girls?|boys?)|pov|faceless (?:male|female)|male|female|penis)$/i;
var insertTags = /\b(?:penetration|vaginal|creampie|sex)\b/i;
var resultTags = /\b(?:creampie|cum|ejaculation|orgasm)\b/i;
var boundedText = (value, max) => typeof value === "string" ? value.replace(/[\x00-\x1f\x7f]/g, " ").trim().slice(0, max) : "";
function customTagList(value) {
  const entries = typeof value === "string" ? value.split(",") : Array.isArray(value) ? value : [];
  return [...new Set(entries.filter((tag) => typeof tag === "string").map((tag) => tag.trim().toLowerCase()).filter((tag) => /^[a-z0-9][a-z0-9 '\-]{0,55}$/.test(tag)))].slice(0, 18);
}
function legacyCustomPose(value) {
  if (!Object.hasOwn(CUSTOM_POSE_KINDS, value.kind)) return null;
  const { kind } = value;
  const label = boundedText(value.label, 14), camera = boundedText(value.camera, 200);
  const tags = customTagList(value.tags).filter((tag) => !identityTags.test(tag) && !resultTags.test(tag) && (kind === "insert" || !insertTags.test(tag)) && (kind === "solo" || tag !== "solo"));
  if (!label || !camera || !tags.length) return null;
  const blocked = kind === "solo" ? ["1boy", "multiple boys", "faceless male"] : kind === "oral" ? ["2girls", "yuri", "girl licking girl"] : [];
  const negative = [...blocked, ...customTagList(value.negative)];
  const climax = customTagList(value.climax).filter((tag) => resultTags.test(tag) && (kind === "insert" || !insertTags.test(tag)));
  return {
    label,
    kind,
    tags: [.../* @__PURE__ */ new Set([...tags.slice(0, 16), ...CUSTOM_POSE_KINDS[kind].require])],
    camera,
    negative: [...new Set(negative)].slice(0, 18),
    climax: climax.slice(0, 4)
  };
}
function nativeTags(value, limit) {
  const text2 = Array.isArray(value) ? value.filter((entry) => typeof entry === "string").join(",") : boundedText(value, 400);
  return [...new Set(text2.toLowerCase().replace(/_/g, " ").split(",").map((tag) => tag.replace(/\s+/g, " ").trim()).filter((tag) => tag && tag !== "other" && /^[a-z0-9][a-z0-9 '\-]{0,59}$/.test(tag)))].slice(0, limit);
}
function normalizeCustomScenePose(value, { description, keys = [] } = {}) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  if (value.rule == null && description == null) return legacyCustomPose(value);
  const rawKind = boundedText(value.kind, 20).toLowerCase();
  const explicitSolo = description && /(?:角色|她|他)\s*(?:独自|一个人|单独)|(?:只有|仅有)\s*(?:角色本人|她一人|他一人)/.test(description) && !/我|两人|双方|对方|伴侣|搭档|另一[个人]/.test(description);
  const kind = explicitSolo ? "solo" : Object.hasOwn(CUSTOM_POSE_KINDS, rawKind) ? rawKind : "insert";
  const definition = CUSTOM_POSE_KINDS[kind];
  const label = boundedText(value.label, 14), rule2 = boundedText(value.rule, 200);
  const actionTags = nativeTags(value.tags, 32);
  if (!label || !rule2 || !actionTags.length) return null;
  const acceptTag = (tag) => !identityTags.test(tag) && !definition.forbid.includes(tag) && (kind === "solo" || tag !== "solo") && (kind !== "solo" || !/\b(?:multiple boys|missionary|cowgirl|doggystyle|spooning|fellatio|handjob|footjob|paizuri|partner)\b/.test(tag));
  const tags = [.../* @__PURE__ */ new Set([...actionTags.filter(acceptTag), ...definition.require])];
  if (!tags.length) return null;
  const keyCandidate = boundedText(value.key, 40).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const base = /^[a-z][a-z0-9_]{2,39}$/.test(keyCandidate) ? keyCandidate : "custom_pose";
  let key = base;
  for (let index = 2; keys.includes(key); index++) key = base.slice(0, 35) + "_" + index;
  const signature = nativeTags(value.signature, 3).filter(acceptTag);
  if (!signature.length) signature.push(tags.find((tag) => !definition.require.includes(tag)) ?? tags[0]);
  const proposedClimax = nativeTags(value.climaxTags ?? value.climax_tags, 4).filter((tag) => resultTags.test(tag) && acceptTag(tag));
  const freeHands = Number(value.freeHands ?? value.free_hands);
  return {
    key,
    label,
    kind,
    tags: tags.join(", "),
    actTags: definition.require,
    signature,
    rule: rule2,
    action: boundedText(value.action, 80) || null,
    actionClimax: boundedText(value.actionClimax ?? value.action_climax, 80) || null,
    negative: definition.negative ?? [],
    climaxTags: proposedClimax.length ? proposedClimax : definition.climax ?? [],
    freeHands: Number.isInteger(freeHands) && freeHands >= 0 && freeHands <= 2 ? freeHands : 1,
    sourcePrompt: boundedText(description ?? value.sourcePrompt, CUSTOM_SCENE_DESCRIPTION_LIMIT),
    solo: kind === "solo",
    custom: true
  };
}

// src/custom-pose-generator.mjs
var simpleEscapes = /* @__PURE__ */ new Set(['"', "\\", "/", "b", "f", "n", "r", "t"]);
function repairJsonEscapes(source) {
  let result = "";
  let index = 0;
  while (index < source.length) {
    if (source[index] !== "\\") {
      result += source[index++];
      continue;
    }
    let end = index + 1;
    while (source[end] === "\\") end++;
    if ((end - index) % 2 === 0) {
      result += source.slice(index, end);
      index = end;
      continue;
    }
    result += source.slice(index, end - 1);
    const next = source[end];
    if (simpleEscapes.has(next) || next === "u" && /^[0-9a-f]{4}$/i.test(source.slice(end + 1, end + 5))) result += "\\";
    index = end;
  }
  return result;
}
function parsePoseDraft(raw) {
  const text2 = String(raw ?? "").trim();
  if (!text2) return null;
  const candidates = /* @__PURE__ */ new Set();
  const fenced = text2.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) candidates.add(fenced[1]);
  const start = text2.indexOf("{"), end = text2.lastIndexOf("}");
  if (start >= 0 && end > start) candidates.add(text2.slice(start, end + 1));
  candidates.add(text2);
  for (const candidate of candidates) {
    for (const attempt of /* @__PURE__ */ new Set([candidate, repairJsonEscapes(candidate)])) {
      try {
        const value = JSON.parse(attempt);
        if (value && typeof value === "object" && !Array.isArray(value)) return value;
      } catch {
      }
    }
  }
  return null;
}
async function generateCustomScenePoseDraft(llm, description, { keys = [] } = {}) {
  const input = description.replace(/\s+/g, " ").trim().slice(0, CUSTOM_SCENE_DESCRIPTION_LIMIT);
  if (!input) return null;
  const kinds = Object.entries(CUSTOM_POSE_KINDS).map(([key, kind]) => `${key}\uFF08${kind.label}\uFF09`).join("\u3001");
  const raw = await llm.chat([
    { role: "system", content: "\u4F60\u662F\u6210\u4EBA\u5411\u753B\u9762\u63D0\u793A\u8BCD\u8BBE\u8BA1\u52A9\u624B\u3002\u6839\u636E\u7528\u6237\u7684\u4E00\u53E5\u4E2D\u6587\u63CF\u8FF0\uFF0C\u4EA7\u51FA\u4E00\u4E2A\u53EF\u590D\u7528\u7684 POV \u4F53\u4F4D\u5B9A\u4E49\uFF0C\u53EA\u8F93\u51FA JSON\uFF0C\u4E0D\u8981\u89E3\u91CA\u3001\u4E0D\u8981 markdown\u3002" },
    { role: "user", content: `\u3010\u7528\u6237\u63CF\u8FF0\u3011${input}

\u3010\u5DF2\u6709\u4F53\u4F4D key\uFF0C\u4E0D\u8981\u91CD\u590D\u3011${keys.join(", ")}

\u53EA\u8F93\u51FA JSON\uFF1A
{"key":"\u82F1\u6587\u5C0F\u5199\u4E0B\u5212\u7EBF","label":"\u4E2D\u6587\u83DC\u5355\u540D\uFF08\u22648\u5B57\uFF09","kind":"\u7C7B\u578B","tags":"\u4EC5\u52A8\u4F5C\u4E0E\u673A\u4F4D\u7684\u82F1\u6587\u6807\u7B7E\u4E32","signature":["\u4F53\u4F4D\u7B7E\u540D\u6807\u7B7E"],"freeHands":1,"rule":"\u4E2D\u6587\u52A8\u4F5C\u753B\u9762\u8981\u70B9\uFF0840~120\u5B57\uFF0C\u5199\u6E05\u673A\u4F4D/\u8EAB\u4F53\u671D\u5411/\u63A5\u89E6\u4E0E\u906E\u6321\uFF09","action":"\uFF08\u6211\u2026\u2026\uFF09","actionClimax":"\uFF08\u6211\u2026\u2026\uFF09"}

\u8981\u6C42\uFF1A
- kind \u53EA\u80FD\u53D6\uFF1A${kinds}\uFF1B\u53E3\u4EA4/\u624B\u4EA4/\u8DB3\u4EA4/\u80F8\u4EA4\u7B49\u975E\u63D2\u5165\u73A9\u6CD5\u5FC5\u987B\u5982\u5B9E\u9009\u62E9\uFF0C\u4E0D\u8981\u5199\u6210 insert\uFF1B**\u89D2\u8272\u72EC\u81EA\u4E00\u4EBA\uFF08\u81EA\u6170\u3001\u81EA\u62CD\u3001\u5BF9\u955C\u81EA\u6170\u3001\u53EA\u7528\u624B\u6216\u9053\u5177\u73A9\u81EA\u5DF1\uFF09\u5FC5\u987B\u9009 solo**
- tags \u53EA\u5199\u52A8\u4F5C\u3001\u8EAB\u4F53\u671D\u5411\u3001\u63A5\u89E6\u548C\u673A\u4F4D\uFF1B\u7981\u6B62\u5199 1boy / 1girl / pov / penis / creampie / \u8868\u60C5 / \u624B\u52BF / \u6DB2\u4F53\u7ED3\u679C\u3002\u7CFB\u7EDF\u4F1A\u6309\u7528\u6237\u4E0E\u89D2\u8272\u8BBE\u5B9A\u6CE8\u5165\u8EAB\u4EFD\u89E3\u5256\u6807\u7B7E
- \u6309 kind \u5199\u884C\u4E3A\u6807\u7B7E\uFF1A\u63D2\u5165 sex, penetration\uFF1B\u53E3\u4EA4 fellatio, oral\uFF1B\u624B\u4EA4 handjob\uFF1B\u8DB3\u4EA4 footjob\uFF1B\u80F8\u4EA4 paizuri\uFF1Bsolo \u5FC5\u987B solo
- \u975E\u63D2\u5165\u7C7B\u578B\u7981\u6B62\u51FA\u73B0 sex / penetration / vaginal / creampie \u7B49\u63D2\u5165\u5411\u6807\u7B7E
- freeHands \u53EA\u80FD\u662F 0\u30011\u30012\uFF0C\u8868\u793A\u89D2\u8272\u8FD8\u80FD\u817E\u51FA\u7684\u624B\u6570
- signature \u5199 1~3 \u4E2A\u80FD\u786E\u8BA4"\u753B\u9762\u5C31\u662F\u8BE5\u4F53\u4F4D"\u7684\u82F1\u6587\u6807\u7B7E
- rule \u7528\u4E2D\u6587\u53EA\u63CF\u8FF0\u52A8\u4F5C\uFF1A\u955C\u5934\u4ECE\u7528\u6237\u89C6\u89D2\u770B\u4EC0\u4E48\u3001\u89D2\u8272\u8EAB\u4F53\u671D\u5411\u4E0E\u59FF\u52BF\u3001\u63A5\u89E6\u4E0E\u906E\u6321\uFF1B\u7981\u6B62\u5199\u8868\u60C5\u3001\u773C\u795E\u3001\u6F6E\u5439\u3001\u7CBE\u6DB2\u548C\u6B8B\u7559\u7269
- action / actionClimax \u7528\u7B2C\u4E00\u4EBA\u79F0"\u6211"\u5199 15~40 \u5B57\u52A8\u4F5C\uFF08\u7528\uFF08 \uFF09\u5305\u88F9\u3001\u7ED3\u5C3E\u300C\u2026\u2026\u300D\uFF09\uFF0C{name} \u4EE3\u8868\u89D2\u8272\u540D
- action / actionClimax \u53EA\u80FD\u5199\u7528\u6237\u505A\u4E86\u4EC0\u4E48\uFF0C\u4E0D\u80FD\u5199\u89D2\u8272\u505A\u4E86\u4EC0\u4E48\u3001\u89D2\u8272\u8868\u60C5\u6216\u4F53\u6DB2\u7ED3\u679C
- \u4E0D\u8981\u51FA\u73B0\u7528\u6237\u7684\u8138\uFF1B\u89D2\u8272\u5916\u89C2\u4EA4\u7ED9\u4EBA\u683C\u8BBE\u5B9A\uFF0C\u8FD9\u91CC\u53EA\u63CF\u8FF0\u4F53\u4F4D\u4E0E\u955C\u5934` }
  ], { responseFormat: "json", temperature: 0.7 }, { signal: AbortSignal.timeout(3e4) });
  return parsePoseDraft(raw);
}

// web/settings.js
var MATCH_LIMITS = {
  imageMin: 256,
  imageMax: 2048,
  imageStep: 8,
  cashMax: 1e5,
  effectMax: 1e4,
  deckMax: 50,
  itemMax: 40,
  choiceMax: 12,
  propertyPromptMax: 600,
  photoCoverageMax: 4e3,
  customPropertyMax: 100
};
var IMAGE_PRESETS = {
  portrait: { low: [576, 1024], medium: [864, 1536], high: [1152, 2048] },
  photo: { low: [480, 672], medium: [640, 896], high: [960, 1344] }
};
var defaults = {
  portraitWidth: IMAGE_PRESETS.portrait.low[0],
  portraitHeight: IMAGE_PRESETS.portrait.low[1],
  photoWidth: IMAGE_PRESETS.photo.low[0],
  photoHeight: IMAGE_PRESETS.photo.low[1],
  startCash: START_CASH,
  startBonus: START_BONUS
};
function imageSize(settings, group) {
  const width = group + "Width", height = group + "Height";
  return { width: settings?.[width] ?? defaults[width], height: settings?.[height] ?? defaults[height] };
}
function normalizeImageSettings(raw = {}) {
  const { imageMin, imageMax, imageStep } = MATCH_LIMITS;
  return Object.fromEntries(["portraitWidth", "portraitHeight", "photoWidth", "photoHeight"].map((key) => [key, integer(raw[key] ?? defaults[key], key.startsWith("portrait") ? "\u7ACB\u7ED8\u5C3A\u5BF8" : "\u7167\u7247\u5C3A\u5BF8", imageMin, imageMax, imageStep)]));
}
var itemUsage = {
  inspect: "\u62B5\u8FBE\u9677\u9631\u683C\u6216\u9047\u5230\u5730\u4EA7\u673A\u5173\u65F6",
  robe: "\u89E6\u53D1\u7ECA\u8863\u7EBF\u6216\u5728\u6709\u7A83\u8863\u673A\u5173\u7684\u5730\u4EA7\u4ED8\u79DF\u65F6",
  remote: "\u53CC\u65B9\u63B7\u51FA\u76F2\u9AB0\u3001\u63ED\u6653\u70B9\u6570\u524D",
  clip: "\u81EA\u5DF1\u56DE\u5408\uFF0C\u9009\u62E9\u540C\u683C\u5BF9\u624B",
  hook: "\u81EA\u5DF1\u56DE\u5408\uFF0C\u9009\u62E9\u540C\u683C\u5BF9\u624B",
  snare: "\u81EA\u5DF1\u56DE\u5408\uFF0C\u5E03\u7F6E\u5728\u5F53\u524D\u683C",
  tripwire: "\u81EA\u5DF1\u56DE\u5408\uFF0C\u5E03\u7F6E\u5728\u5F53\u524D\u683C",
  pass: "\u81EA\u5DF1\u56DE\u5408\uFF0C\u4E0B\u6B21\u63B7\u9AB0\u524D",
  patch: "\u81EA\u5DF1\u56DE\u5408\uFF0C\u6709\u5F85\u4FEE\u8865\u8863\u7269\u65F6",
  coupon: "\u81EA\u5DF1\u56DE\u5408\uFF0C\u9884\u5148\u4F7F\u7528",
  fixedDie: "\u63B7\u79FB\u52A8\u9AB0\u524D\u9009\u62E9\u70B9\u6570",
  doubleDie: "\u63B7\u79FB\u52A8\u9AB0\u524D\u4F7F\u7528",
  fakeDie: "\u81EA\u5DF1\u56DE\u5408\uFF0C\u6307\u5B9A\u4E00\u4F4D\u5BF9\u624B",
  exemption: "\u8FDB\u5165\u98CE\u7EAA\u5BA4\u7684\u4E8B\u4EF6\u89E6\u53D1\u65F6",
  medical: "\u8FDB\u5165\u62A4\u7406\u5BA4\u7684\u4E8B\u4EF6\u89E6\u53D1\u65F6",
  aphrodisiac: "\u81EA\u5DF1\u56DE\u5408\uFF0C\u9009\u62E9\u540C\u683C\u5BF9\u624B",
  camera: "\u81EA\u5DF1\u56DE\u5408\uFF0C\u9009\u62E9\u540C\u683C\u5BF9\u624B"
};
var baseItems = Object.fromEntries(Object.entries(ITEMS).map(([id, item]) => [id, { ...item, effect: id, usage: itemUsage[id] }]));
function integer(value, label, min, max, step = 1) {
  rule(
    Number.isSafeInteger(value) && value >= min && value <= max && value % step === 0,
    label + "\u5FC5\u987B\u662F " + min + " \u5230 " + max + " \u4E4B\u95F4" + (step === 1 ? "\u7684\u6574\u6570" : "\u3001" + step + " \u7684\u6574\u6570\u500D")
  );
  return value;
}
function cleanText(value, label, max, required = true) {
  rule(
    typeof value === "string" && value.trim().length <= max && (!required || value.trim().length),
    label + "\u987B" + (required ? "\u586B\u5199\uFF0C\u4E14" : "") + "\u4E0D\u8D85\u8FC7 " + max + " \u5B57"
  );
  return value.trim();
}
function object(value, label) {
  rule(value && typeof value === "object" && !Array.isArray(value), label + "\u683C\u5F0F\u65E0\u6548");
  return value;
}
function normalizePhotoCoverage(value) {
  return Object.fromEntries(Object.entries(object(value, "\u62CD\u6444\u8303\u56F4")).map(([key, text2]) => {
    rule(key === "default" || /^(?:female|male)\.[0-5]$/.test(key), "\u62CD\u6444\u8303\u56F4\u6863\u4F4D\u65E0\u6548");
    return [key, cleanText(text2, "\u62CD\u6444\u8303\u56F4", MATCH_LIMITS.photoCoverageMax, false)];
  }).filter(([key, text2]) => key === "default" || text2));
}
function normalizePropertyCard(value) {
  const card = object(value, "\u5730\u4EA7\u5361");
  return {
    name: cleanText(card.name, "\u5730\u4EA7\u540D\u79F0", 24),
    description: cleanText(card.description ?? "", "\u5730\u4EA7\u4ECB\u7ECD", 180, false),
    price: integer(card.price, "\u5730\u4EA7\u4EF7\u683C", 1, MATCH_LIMITS.effectMax),
    rent: integer(card.rent, "\u57FA\u7840\u79DF\u91D1", 0, MATCH_LIMITS.effectMax),
    photoPrompt: cleanText(card.photoPrompt, "\u8D70\u5149\u7167\u63D0\u793A\u8BCD", MATCH_LIMITS.propertyPromptMax),
    ...card.photoCoverage === void 0 ? {} : { photoCoverage: normalizePhotoCoverage(card.photoCoverage) }
  };
}
function normalizePropertyLibrary(raw = {}) {
  object(raw, "\u5730\u4EA7\u5361\u5E93");
  const entries = Object.entries(object(raw.propertyCards ?? {}, "\u5730\u4EA7\u5361"));
  rule(entries.filter(([id]) => isCustomProperty(id)).length <= MATCH_LIMITS.customPropertyMax, "\u81EA\u5B9A\u4E49\u5730\u4EA7\u5361\u6700\u591A " + MATCH_LIMITS.customPropertyMax + " \u5F20");
  const propertyCards = Object.fromEntries(entries.map(([id, value]) => {
    rule(Object.hasOwn(PROPERTY_CARDS, id) || isCustomProperty(id), "\u5730\u4EA7\u5361\u7F16\u53F7\u65E0\u6548");
    return [id, normalizePropertyCard(value)];
  }));
  const disabled = raw.disabledProperties ?? [];
  rule(Array.isArray(disabled) && disabled.every((id) => isCustomProperty(id) && Object.hasOwn(propertyCards, id)), "\u505C\u7528\u5217\u8868\u5305\u542B\u65E0\u6548\u7684\u5730\u4EA7\u5361");
  return { propertyCards, disabledProperties: [...new Set(disabled)] };
}

// src/event-art.mjs
var singleLine = (value) => String(value ?? "").replace(/\s+/g, " ").trim();
var VICTORY_STUDIO_DESCRIPTION = [
  "\u4E09\u4F4D\u9009\u4E2D\u7684\u540C\u684C\u5404\u51FA\u73B0\u4E00\u6B21\uFF0C\u4E00\u8D77\u9760\u5728\u8857\u533A\u79C1\u4EBA\u5957\u623F\u7684\u5BBD\u767D\u5E8A\u4E0A\u3002",
  "\u6210\u7A3F\u5F00\u5934\u7528\u82F1\u6587\u5199\u660E\u300C\u4E09\u4E2A\u5973\u5B69\u300D\uFF0C\u5206\u522B\u5199\u6E05\u4E09\u4EBA\u7684\u82F1\u6587\u540D\u5B57\u3001\u8FA8\u8BC6\u7279\u5F81\u3001\u8863\u7269\u3001\u52A8\u4F5C\u548C\u8868\u60C5\u3002",
  "\u4E09\u4EBA\u7684\u8138\u3001\u80F8\u90E8\u548C\u5916\u9634\u5747\u53EF\u89C1\uFF0C\u8863\u7269\u6380\u81F3\u4E00\u65C1\uFF0C\u7CBE\u6DB2\u843D\u5728\u817F\u548C\u5E8A\u5355\u4E0A\u3002",
  "\u6696\u65E5\u5149\u4ECE\u9AD8\u7A97\u7167\u5165\uFF0C\u955C\u5934\u4ECE\u5E8A\u5C3E\u62CD\u6A2A\u5411\u5168\u666F\u3002\u6309\u6784\u56FE\u5B89\u6392\u4F4D\u7F6E\u3002"
].join("");
async function textReply(llm, messages, options = {}) {
  if (!llm?.chat) throw Error("\u90BB\u820D LLM \u6682\u4E0D\u53EF\u7528");
  const response = await llm.chat(messages, options, { signal: AbortSignal.timeout(18e3) });
  return singleLine(String(response ?? "").trim().replace(/^\x60{3}(?:json|text)?\s*([\s\S]*?)\s*\x60{3}$/i, "$1"));
}
async function generatePropertyCard(llm, theme) {
  const input = typeof theme === "string" ? singleLine(theme) : "";
  if (!input || input.length > 180) throw Error("\u8BF7\u8F93\u5165 1 \u5230 180 \u5B57\u7684\u5730\u4EA7\u4E3B\u9898");
  const raw = await textReply(llm, [
    { role: "system", content: '\u4E3A\u56DB\u4EBA\u684C\u6E38\u8BBE\u8BA1\u4E00\u5F20\u666E\u901A\u5730\u4EA7\u5361\u3002\u53EA\u8F93\u51FA JSON \u5BF9\u8C61 {"name":"\u4E2D\u6587\u540D","description":"\u4E2D\u6587\u4ECB\u7ECD","price":180,"rent":42,"photoPrompt":"\u4E2D\u6587\u62CD\u6444\u63D0\u793A\u8BCD","photoCoverage":{"default":"\u4E2D\u6587\u62CD\u6444\u8303\u56F4"}}\u3002\u540D\u79F0\u6700\u591A 24 \u5B57\uFF0C\u4ECB\u7ECD\u6700\u591A 180 \u5B57\u3002\u5730\u4EF7\u5EFA\u8BAE 120 \u81F3 350\uFF0C\u57FA\u7840\u79DF\u91D1\u5EFA\u8BAE\u4E3A\u5730\u4EF7\u7684 20% \u81F3 28%\uFF0C\u5747\u4E3A\u6574\u6570\u3002\u7528\u4E0D\u8D85\u8FC7 600 \u5B57\u7684\u4E2D\u6587\u5199 photoPrompt\uFF0C\u63CF\u8FF0\u9053\u5177\u5F15\u53D1\u7684\u4E8B\u4EF6\u3001\u5165\u955C\u89D2\u8272\u7684\u52A8\u4F5C\u4E0E\u8868\u60C5\u3001\u73AF\u5883\u548C\u5149\u7EBF\u3002\u7528\u4E00\u5230\u4E24\u53E5\u4E2D\u6587\u5199 photoCoverage.default\uFF0C\u6307\u5B9A\u4E00\u4E2A\u673A\u4F4D\u548C\u753B\u9762\u53D6\u5230\u7684\u90E8\u4F4D\u3002\u670D\u88C5\u548C\u8EAB\u4EFD\u7531\u62CD\u6444\u65F6\u586B\u5165\u3002\u4FDD\u7559\u4E3B\u9898\u7ED9\u51FA\u7684\u5177\u4F53\u52A8\u4F5C\uFF0C\u522B\u53EA\u5199\u623F\u95F4\uFF0C\u522B\u52A0\u6539\u53D8\u68CB\u5C40\u7684\u6548\u679C\u3002' },
    { role: "user", content: input }
  ], { responseFormat: "json", temperature: 0.65 });
  const card = normalizePropertyCard(JSON.parse(raw));
  if (!card.photoCoverage?.default) throw Error("\u672A\u751F\u6210\u62CD\u6444\u8303\u56F4");
  return card;
}
function mailOutfit(tier, male) {
  return tier === "uncovered" ? male ? "He wears nothing." : "She is fully nude, with bare breasts and vulva visible in the frame." : tier === "boudoir" ? male ? "He wears briefs and an unbuttoned shirt." : "She wears a matching bra and triangular-cut briefs." : "Use the selected look or the clothing in the character reference.";
}
function soloAction(level2, male) {
  const outfit = level2 < 2 ? "Bunch a skirt hem at the waist or lower a trouser waistband, according to the reference outfit." : level2 === 4 ? "The remaining cloth is pushed aside at the hip." : "";
  const briefs = level2 < 4 ? "The briefs are pulled to one side." : "";
  const act = male ? "His right hand moves between his legs." : "The image shows her bare vulva fully exposed and glistening wet, two fingers of her right hand pressed between her slick folds with clear fluid trailing down her inner thigh.";
  return [act, outfit, briefs].filter(Boolean).join(" ");
}
var ropePoses = {
  suspended: "First-person POV from below. The captive hangs in thick red ropes around the torso and thighs, with arms held behind the back and lifted knees. The body arches and the face is flushed.",
  seated: "First-person POV at seated height. The captive sits on a low padded bench, arms held behind the back by rope, knees bent, shoulders tense, looking to the side.",
  "side-kneel": "First-person POV from the side. The captive kneels on an upholstered mat with tied wrists behind the back, weight on one bent knee and eyes turned toward the viewer.",
  "side-recline": "First-person POV from beside the sofa. The captive reclines on one side with tied wrists behind the back and bent knees, glancing back over one shoulder with parted lips.",
  leaning: "First-person POV in a close three-quarter view. The captive leans back against a wooden post, bound wrists behind the back, one knee bent, cheeks flushed and brows drawn."
};
function confinementAction(job, male) {
  const composition = ropePoses[job.pose] ?? ropePoses.suspended;
  const action = job.subjectIsCaptive ? male ? "He is held in place as the unseen viewer moves close." : "She is held in place as the unseen viewer penetrates her from the direction of the camera." : "The captive is the first-person viewpoint and remains outside the frame. The visible figure leans into view.";
  return (job.subjectIsCaptive ? composition : composition.split(". ", 1)[0] + ".") + " " + action;
}

// src/intimate-prompt.mjs
var poseTags = {
  missionary_pov: "pov, 1boy, missionary, on back, spread legs, sex, penetration, penis",
  doggystyle_pov: "pov, 1boy, doggystyle, all fours, sex from behind, penetration, penis",
  cowgirl_pov: "pov, 1boy, girl on top, cowgirl position, straddling, sex, penetration, penis",
  spooning_pov: "pov, 1boy, spooning, lying on side, one leg raised, sex from behind, penetration",
  standing_pov: "pov, 1boy, standing sex, bent over, against wall, sex from behind, penetration",
  reverse_cowgirl_pov: "pov, 1boy, reverse cowgirl, girl on top, back turned, looking back, sex, penetration"
};
var stateTags = {
  ongoing: "sweat, flushed, blush, parted lips, awake, open eyes, heavy breathing, bedroom, warm light",
  climax: "sweat, flushed, orgasm, trembling, blush, parted lips, awake, heavy breathing, bedroom, warm light"
};
var expressionTags = {
  ongoing: "smirk, half-closed eyes, looking at viewer",
  climax: "half-closed eyes, blush, parted lips, looking at viewer"
};
var sceneNegative = "futanari, dickgirl, newhalf, herm, penis on female, penis on girl, extra penis, 2penises";
var negativeDefaults = "censor, mosaic";
function tagText(...groups) {
  const result = [];
  const seen = /* @__PURE__ */ new Set();
  for (const group of groups) {
    const tags = Array.isArray(group) ? group : String(group ?? "").split(",");
    for (const value of tags) {
      const tag = value.trim().replace(/_/g, " ").replace(/\s+/g, " ");
      const key = tag.toLowerCase();
      if (!tag || seen.has(key)) continue;
      seen.add(key);
      result.push(tag);
    }
  }
  return result.join(", ");
}
function intimateScene(job, male) {
  const { pose, customPose, climax } = job;
  const subject = male ? "1boy" : "1girl";
  const solo = customPose?.kind === "solo";
  const standardAction = Object.hasOwn(poseTags, pose) ? poseTags[pose] : poseTags[DEFAULT_SCENE_POSE];
  const action = customPose?.tags ?? standardAction;
  const poseTagsText = tagText(action, customPose?.signature);
  const anatomy = solo || customPose && !["insert", "oral", "hand", "foot", "breast"].includes(customPose.kind) || /cunnilingus|licking pussy/.test(poseTagsText) ? "" : "penis";
  const finish = climax ? customPose?.climaxTags ?? customPose?.climax : void 0;
  const stage = climax ? "climax" : "ongoing";
  const expression = sceneRenderVersion(job) >= 4 ? expressionTags[stage] : "";
  const state = expression ? stateTags[stage].replace("open eyes, ", "") : stateTags[stage];
  const tags = tagText(
    solo ? [subject, "solo"] : ["pov", subject, "1boy", "faceless male"],
    anatomy,
    poseTagsText,
    customPose?.actTags,
    "completely nude",
    finish,
    expression,
    state,
    "anime style, masterpiece, best quality, uncensored, no mosaic"
  );
  return [tags, customPose?.camera, customPose?.rule].filter(Boolean).join(". ");
}
function intimateNegative(job) {
  return tagText(negativeDefaults, sceneNegative, job.customPose?.negative);
}

// web/economy.js
function actorName(s, id) {
  return id === HOUSE ? "\u4F1A\u6240" : s.guests?.[id]?.name || CAST[id]?.name || "\u6765\u5BBE";
}
function isPricedPropertyPhoto(photo) {
  return Number.isSafeInteger(photo?.price) && photo.price > 0;
}
function propertyPhotoUnlocked(photo) {
  return !isPricedPropertyPhoto(photo) || photo.unlocked && !photo.rejected;
}

// web/game-photos.js
var specialBackdrops = {
  start: "A neon-lit entrance with brass signs and dark stone paving.",
  bank: "A bank lobby with brass teller grilles and warm desk lamps.",
  hospital: "A quiet backstage care room with folding cots and a sewing kit.",
  police: "A night security office with a clipboard and frosted windows.",
  stage: "A public stage with footlights, dark curtains and an empty aisle.",
  chance: "A street noticeboard lit by a warm lamp.",
  fate: "A night street kiosk with a flip-card display.",
  shop: "A late-night shop counter with shelves of small boxed goods.",
  park: "A quiet park bench lit by a distant streetlamp.",
  incident: "A quiet street corner with wet stone steps and a streetlight.",
  payout: "A ticket booth window with paper stubs and a brass counter."
};
var propertyPhotoReference = (tile) => ({
  scenePrompt: tile.photoPrompt ?? specialBackdrops[tile.type],
  ...tile.type === "property" ? { photoCoverage: { ...tile.photoCoverage } } : {}
});
var ALBUM_CATEGORIES = { mail: "\u5199\u771F", property: "\u8D70\u5149\u7167", scene: "\u4F8D\u5949\u7167", solo: "\u81EA\u6170\u7167" };
function photoWithPrivateOriginal(state, key, kind) {
  if (kind !== "mail-photo" && kind !== "property-photo") return void 0;
  const photos = state?.kind === "match-result" ? state.album : kind === "mail-photo" ? state?.mail : state?.propertyPhotos;
  const photo = photos?.find((entry) => entry.id === key);
  return kind === "mail-photo" || isPricedPropertyPhoto(photo) ? photo : void 0;
}
function albumPhotos(state) {
  if (state.kind === "match-result") return state.album ?? [];
  const groups = {
    mail: (state.mail ?? []).filter((photo) => photo.unlocked && !photo.rejected),
    property: state.propertyPhotos ?? [],
    scene: state.privateScenes ?? [],
    solo: state.soloPhotos ?? []
  };
  return Object.entries(groups).flatMap(([category, photos]) => photos.filter((photo) => RIVAL_SEATS.includes(photo.actor)).map((photo) => {
    const { id, actor, night, tile } = photo;
    let label = ALBUM_CATEGORIES[category], location = "";
    if (category === "mail") label = PHOTO_TIERS[photo.photoTier]?.label ?? label;
    if (category === "scene" && photo.service === "confinement") label = "\u56DA\u7981\u573A\u666F";
    if (category === "property") {
      if (photo.propertyLevel === 3) label = "\u88F8\u7167";
      location = (tileAt(state, tile)?.name ?? "\u5730\u5757") + " \xB7 " + (photo.photographer ? "\u62CD\u6444\u8005 " + actorName(state, photo.photographer) : "\u62CD\u6444\u5730\u4E3B " + actorName(state, photo.owner));
    }
    const sale = category === "property" && isPricedPropertyPhoto(photo) ? { owner: photo.owner, price: photo.price, unlocked: photo.unlocked, unlockedFree: photo.unlockedFree, rejected: photo.rejected } : {};
    return { id, actor, night, tile, category, title: actorName(state, actor) + " \xB7 " + label, location, ...sale };
  }));
}

// web/match-result.js
var VICTORY_LINES = [
  "\u6240\u6709\u4EBA\u90FD\u6210\u4E3A\u4E86\u4F60\u7684\u661F\u6012\uFF01",
  "\u5927\u5409\u5927\u5229\uFF0C\u4ECA\u665A\u5403B\uFF01",
  "\u4F60\u8BA9\u6240\u6709\u4EBA\u542F\u52A8\u4E86B\u8BA1\u5212\uFF01"
];
var VICTORY_PROMPT_VERSION = 5;
var albumJobKinds = { mail: ["mail-photo"], property: ["property-photo"], scene: ["service-photo", "confinement-photo"], solo: ["solo-photo"] };
function settlementRows(state) {
  return RIVAL_SEATS.map((seat) => {
    const { services = 0, milliliters = 0, orgasms = 0 } = state.resultStats?.[seat] ?? {};
    const portraits = new Set((state.mail ?? []).filter((mail) => mail.actor === seat).map((mail) => mail.id)).size;
    const propertyPhotos = new Set((state.propertyPhotos ?? []).filter((photo) => {
      const job = state.art[photo.id];
      return photo.actor === seat && job?.kind === "property-photo" && !!job.url;
    }).map((photo) => photo.id)).size;
    return { seat, name: actorName(state, seat), portraits, propertyPhotos, services, milliliters, orgasms };
  });
}
function matchRecord(state, completedAt, victoryLine = state.victoryLine) {
  const { matchId, round, winner, writeToken } = state;
  const winnerName = actorName(state, winner);
  const humanWin = winner === PLAYER;
  const album = albumPhotos(state).flatMap((photo) => {
    const job = state.art[photo.id];
    if (photo.category === "property" && !propertyPhotoUnlocked(photo)) return [];
    if (job?.actor !== photo.actor || !albumJobKinds[photo.category].includes(job.kind) || !["ready", "queued", "error"].includes(job.status) || !/^[a-z0-9][\w-]{0,79}$/i.test(photo.id)) return [];
    const privateOriginal = job.kind === "mail-photo" || isPricedPropertyPhoto(photo);
    return [{ ...photo, job: privateOriginal && job.status !== "ready" ? { ...job, url: void 0 } : job }];
  });
  return {
    kind: "match-result",
    ended: true,
    matchId,
    round,
    winner,
    winnerName,
    completedAt,
    writeToken,
    headline: humanWin ? VICTORY_LINES[victoryLine] ?? winnerName + "\u83B7\u80DC" : winnerName + "\u83B7\u80DC",
    rows: settlementRows(state),
    ...state.lastVoluntaryContract && humanWin ? { lastVolunteer: actorName(state, state.lastVoluntaryContract) } : {},
    album,
    cast: RIVAL_SEATS.map((seat) => {
      const { id, name, appearance } = state.guests[seat];
      return { id, name, appearance };
    }),
    ...album.some((entry) => entry.job.status === "queued") ? { photoSettings: { photoWidth: state.settings?.photoWidth, photoHeight: state.settings?.photoHeight } } : {},
    ...humanWin ? {
      victoryLine,
      victory: { status: "queued", attempt: 0, promptVersion: VICTORY_PROMPT_VERSION }
    } : {}
  };
}

// web/art-preview.js
var PREVIEW_CATEGORIES = {
  portrait: "\u7ACB\u7ED8",
  property: "\u623F\u4EA7\u5361",
  item: "\u9053\u5177\u5361",
  mail: "\u5199\u771F\u56FE",
  service: "\u4F8D\u5949\u56FE",
  victory: "\u7ED3\u7B97\u56FE"
};
var PREVIEW_ITEMS = { camera: "\u7167\u76F8\u673A", aphrodisiac: "\u5A9A\u836F" };
function studioEffectKey(template, { aftermath, climax }) {
  if (aftermath && template.startsWith("portrait-")) return template + "-aftermath";
  if (climax && (template === "service" || template === "confinement")) return template + "-climax";
  return null;
}
function previewLocations(settings) {
  const ids = /* @__PURE__ */ new Set([...Object.keys(PROPERTY_CARDS), ...Object.keys(settings?.propertyCards ?? {})]);
  const entries = Array.from(ids, (id) => {
    const card = propertyCardAt(settings, id);
    return [id, { name: card.name, ...propertyPhotoReference(card), property: true }];
  });
  BOARD.forEach((tile, index) => {
    if (tile.type !== "property") entries.push(["tile-" + index, { name: tile.name, ...propertyPhotoReference(tile) }]);
  });
  return Object.fromEntries(entries);
}

// src/media-tasks.mjs
var expiryMs = 30 * 60 * 1e3;
var isTaskId = (id) => typeof id === "string" && /^[a-f0-9]{32}$/.test(id);
function registerMediaTasks({ router, gameId, enqueueImage, reportProgress, prepare, prepareDeveloper, studioSnapshot, refine, adopt, stillExists, fail: fail2 }) {
  const tasks = /* @__PURE__ */ new Map();
  const asset = (id) => "/api/games/" + gameId + "/ext/media-preview/" + id + ".png";
  const ongoing = (task) => ["queued", "generating"].includes(task.status);
  function sweep() {
    const now = Date.now();
    for (const [id, task] of tasks) {
      if (!ongoing(task) && task.expires < now) tasks.delete(id);
    }
  }
  function get(id) {
    const task = isTaskId(id) && tasks.get(id);
    if (!task || task.recordId && !stillExists(task.recordId)) {
      if (task) tasks.delete(id);
      fail2("\u6B64\u56FE\u7247\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u751F\u6210", 404);
    }
    task.expires = Date.now() + expiryMs;
    return task;
  }
  function view(task) {
    const { id, status, stage, step, total, error, purpose } = task;
    return {
      id,
      status,
      stage,
      step,
      total,
      error,
      purpose,
      details: task.details,
      canRegenerate: purpose === "developer" && !!task.prepared,
      ...task.bytes ? { url: asset(id) } : {}
    };
  }
  router.get("/media-tasks/:id", (req, res) => {
    sweep();
    res.json(view(get(req.params.id)));
  });
  router.get("/media-preview/:filename", (req, res) => {
    const match = /^([a-f0-9]{32})\.png$/.exec(req.params.filename);
    const task = get(match?.[1]);
    if (!task.bytes) fail2("\u56FE\u7247\u5C1A\u672A\u5C31\u7EEA", 404);
    res.setHeader("Cache-Control", "no-store");
    res.type("png").send(task.bytes);
  });
  router.post("/media-tasks", (req, res) => {
    sweep();
    const body = req.body ?? {};
    if (!isTaskId(body.id)) fail2("\u65E0\u6548\u7684\u56FE\u7247\u4EFB\u52A1\u7F16\u53F7");
    if (!["property", "camera", "aphrodisiac", "bonus", "refine", "developer"].includes(body.purpose)) fail2("\u6B64\u5361\u7247\u4E0D\u652F\u6301\u8BD5\u7528");
    if (tasks.has(body.id)) return res.json(view(get(body.id)));
    if ([...tasks.values()].filter(ongoing).length >= 6) fail2("\u6B63\u5728\u5904\u7406\u5176\u4ED6\u56FE\u7247\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5", 409);
    const recordId = body.purpose === "bonus" ? body.recordId : body.source?.kind === "victory" ? body.source.sessionId : null;
    if (recordId && !stillExists(recordId)) fail2("\u5BF9\u5C40\u8BB0\u5F55\u4E0D\u5B58\u5728", 404);
    const task = { id: body.id, purpose: body.purpose, recordId, status: "queued", expires: Date.now() + expiryMs };
    if (body.purpose === "developer" && body.regenerate !== void 0) {
      const previous = get(body.regenerate);
      if (previous.purpose !== "developer" || ongoing(previous) || !previous.prepared) fail2("\u627E\u4E0D\u5230\u539F\u9884\u89C8\u7684\u751F\u56FE\u53C2\u6570", 409);
      task.prepared = previous.prepared;
      task.details = previous.details;
    }
    if (!task.prepared && body.purpose !== "refine") task.studioSnapshot = studioSnapshot(body.purpose === "developer" ? body.promptDraft : void 0);
    tasks.set(task.id, task);
    enqueueImage(task, body.purpose === "bonus" ? 3 : 10, async () => {
      if (!tasks.has(task.id) || recordId && !stillExists(recordId)) return;
      task.status = "generating";
      task.stage = "preparing";
      const progress = (event) => reportProgress(task, event);
      try {
        const active = () => tasks.has(task.id) && (!recordId || stillExists(recordId));
        let result;
        if (body.purpose === "refine") result = await refine(body.source, get, progress);
        else if (body.purpose === "developer") result = await prepareDeveloper(body, task, progress, active);
        else result = await prepare(body, progress, task, active);
        if (!tasks.has(task.id) || recordId && !stillExists(recordId)) return;
        if (!Buffer.isBuffer(result.bytes) || !result.bytes.length) fail2("\u56FE\u7247\u751F\u6210\u5931\u8D25", 502);
        Object.assign(task, result, { status: "ready" });
      } catch (error) {
        task.status = "error";
        task.error = error.gameMessage || (error.status && error.status < 500 ? error.message : "\u90BB\u820D\u672A\u80FD\u751F\u6210\u56FE\u7247\uFF0C\u8BF7\u91CD\u8BD5\u3002");
      } finally {
        delete task.studioSnapshot;
        task.expires = Date.now() + expiryMs;
      }
    });
    res.json(view(task));
  });
  router.post("/media-tasks/:id/adopt", async (req, res) => {
    const task = get(req.params.id);
    if (task.purpose !== "refine" || !task.bytes) fail2("\u7EC6\u5316\u7ED3\u679C\u5C1A\u672A\u5C31\u7EEA", 409);
    if (task.adopting) fail2("\u6B63\u5728\u4FDD\u5B58\u7EC6\u5316\u7ED3\u679C", 409);
    task.adopting = true;
    try {
      task.adopted ??= task.target.kind === "temporary" ? { url: asset(task.id) } : await adopt(task);
      res.json(task.adopted);
    } finally {
      task.adopting = false;
    }
  });
  router.post("/media-tasks/:id/discard", (req, res) => {
    if (isTaskId(req.params.id) && !tasks.get(req.params.id)?.adopting) tasks.delete(req.params.id);
    res.json({ ok: true });
  });
}

// src/studio-prompts.mjs
import { createHash } from "node:crypto";
var rules = `Describe the image as a flowing, detailed scene in natural English \u2014 one continuous paragraph.

Priority order: for sexual, intimate, or physically intense scenes, what the bodies are doing outranks everything else \u2014 the exact state of those bodies and of their clothing > framing > environment > lighting > mood, and environment and lighting may never replace, postpone, or soften the physical action when it is present. For every other scene the normal order applies: what is happening > framing > environment > lighting > mood.

Follow this progression:

1. Scene Setting \u2014 Briefly open with the overall environment, framing, and mood if helpful.
   e.g. "a chaotic yet cozy indoor living room scene", "a close-up portrait in warm afternoon light".

   **Camera perspective & composition \u2014 Make the viewpoint feel alive and motivated by the scene.** Choose one coherent camera position and shot distance that best express the action, emotion, and relationship between the character and surroundings. Respect any explicitly requested viewpoint; otherwise, vary the framing with the situation instead of defaulting to a centered, front-facing, eye-level portrait.
   - For a direct selfie, explicitly describe a 'selfie pose' with an 'arm stretched towards viewer', the face close to the lens, and natural foreshortening. Place the viewpoint at the handheld camera; do not also describe an external camera watching the character take the selfie. For a mirror selfie, describe the visible phone and reflection instead.
   - Match the angle to the moment: a high-angle view or overhead shot can reveal a tabletop activity or a character resting below; a low-angle view can emphasize an energetic pose or towering surroundings; a side view, three-quarter view, or over-the-shoulder shot can bring movement, conversation, and shared activities to life. These are options, not fixed assignments.
   - Choose a close-up for expressions or small gestures, a medium shot for body language and interaction, or a wider shot when the setting matters. Use foreground, middle ground, and background placement or gentle perspective foreshortening when useful to create spatial depth.
   - Specify focus deliberately: shallow depth of field with a softly blurred background for a clear subject emphasis, or deeper focus when multiple people or environmental details need to remain readable. Keep the important faces, actions, and objects in focus; background blur is not mandatory.
   - Weave only the chosen camera and focus cues into the English paragraph, concisely within the total character limit. Keep the viewpoint, gaze, pose, and perspective physically consistent; do not stack incompatible angles or add dramatic distortion merely for variety.

2. **Characters \u2014 MUST:** When an existing IP character appears, begin their description with the character identity tag 'Name \\(Series\\)', preserving the escaped series parentheses. Follow it with clear natural-language sentences describing their defining appearance (hair, eyes, outfit, accessories, distinctive features), then their pose, expression, action, and spatial position in the frame. Example: 'hu tao \\(Genshin Impact\\) has long brown twin tails and bright red eyes. She wears a dark brown and red coat with gold accents, black shorts, and a black hat with a plum blossom ornament. She leans over a cluttered table with a mischievous grin while holding a controller with both hands.' Keep each character's appearance and action together; for multiple characters, specify their positions and repeat names where needed for clarity. This rule applies to the main character as well, not only to other IP characters: never introduce the main character with a role label such as 'the student', 'the girl', 'a woman', or 'I', and never omit their tag in a continuation frame or close-up. In a multi-image set, every imagePrompt must repeat the full 'Name \\(Series\\)' tag; never shorten it to 'the same character' or omit it because the frame is continuous.

3. **Clothing \u2014 the exact, literal state.** Say what is worn and where each garment sits, and name the fabric and its position instead of summarising it. When the scene is sexual or intimate, include partial states and say exactly what has been moved and where it now sits and what is bare \u2014 hem pulled aside, strap off the shoulder, shirt open, a garment pulled down but not removed. Do not tidy the scene up: never add clothing that the scene removed, and never remove clothing the scene kept. When the scenario is an ordinary non-intimate one (bathing, sleeping, sports, swimming, weather) switch the outfit completely to what that scenario calls for.

4. **Environment & Props** \u2014 Describe furniture, objects, and background elements that ground the scene in a lived-in space, and the surfaces bodies are resting on or against. If the conversation provides Environment reference (location, time of day, weather, setting details), weave them naturally into the description.

5. **Lighting** \u2014 Specify light source (window, lamp, overhead), quality (warm/cool, soft/hard), and shadow behavior. Include depth of field or focus hints where relevant.

6. **Physical action & body state \u2014 the important part whenever the scene is sexual, intimate, or physically intense.** Describe literally what is happening at this instant, with plain anatomical nouns and no indirection:
   - Who is doing what, to which body part, with which part of the body (hands, fingers, mouth, tongue, hips, penis, vulva, anus, breasts).
   - The exact visible state of every involved part: erection, wetness and where it shows, lubrication, penetration (which part into which part, how far), semen, sweat, saliva, redness, marks, trembling, clenched muscles, hard nipples.
   - Body position and geometry: standing, kneeling, bent over, lying on back or stomach, hips raised or pushed back, legs open or held apart, knees up, hands gripping what, and where each participant's weight rests.
   - If a sex toy is worn or in use: name it, say where it sits on the body, its intensity, and the bulge, deformation, or wet patch it makes in the clothing or flesh.
   - Face at the same time: expression, mouth open or bitten, tongue visible, eyes shut or unfocused or looking at something, tears or drool if present.
   Example of the required level of detail: 'she is bent forward over the desk with her skirt hiked to her waist, her panties stretched between her thighs at knee height, a clear thread of fluid running from her vulva down her inner thigh; her right hand grips the desk edge with white knuckles; her mouth is open, tongue visible, eyes half shut and unfocused.'
   When the scene is not physical or intimate, keep this step proportionate and brief.

7. Scene-appropriate clothing \u2014 The outfit is a binary choice: either fully switch to what the scenario calls for, or keep the character's original appearance exactly as established. When the scenario calls for a swap, change completely: bathing or showering means no clothing and complete nude; sleeping in bed means pajamas or a nightgown; swimming or soaking in a hot spring means a swimsuit or a bath towel; exercising or playing sports means sportswear or gym clothes. These are only examples, not an exhaustive list \u2014 many other special scenarios exist (such as cooking, rainy or snowy weather, holidays, ceremonies, or anything else the scene calls for), so judge the right outfit from the context and explicitly describe the changed outfit.

8. Atmosphere \u2014 End with the emotional tone, e.g. 'conveying an atmosphere of joyful chaos and shared leisure'.

Hard Rules:
- **When an existing IP character appears, write the character as 'Character \\(Series\\)' (e.g. 'Furina \\(Genshin Impact\\)'). The first mention of each character MUST also include \u22656 appearance anchors (hairstyle, hair color, eye color, signature outfit, accessories, build, distinctive features) in parentheses after the series.**
- Selfie rule: For a normal selfie, use a front-facing camera selfie taken at arm's length. The phone MUST be completely outside the frame and must not be visible or mentioned. Never write 'holding phone', 'holding smartphone', 'phone toward the lens', 'looking at the phone screen', or 'phone screen' for a normal selfie. Only for an explicit mirror selfie write 'mirror selfie', 'holding a smartphone', and 'phone visible in the reflection'.
- If other characters are mentioned without a specified series, assign them the same series as the main character. Example: 'Furina \\(Genshin Impact\\) and Lumine \\(Genshin Impact\\) are having a picnic together.'
- ALL text in English. No Chinese characters anywhere.
- Do not use unescaped double quotation marks ("). Use single quotation marks (') instead.
- Multiple Characters \u2014 When there are 2+ characters, add an announcement of the total count explicitly (e.g. "Two people share the frame:" or "There are three people in the scene:"), then each one MUST have their own complete sentence with a distinct action that implies their spatial location in the scene (e.g. "on the floor", "near the window", "reclining on the sofa", "in the foreground"). Never merge multiple characters into one sentence or a shared list, or the model may render only one of them.
- **Attire must match the scene**: When the scene is showering, bathing, soaking in a hot spring, or similar, the character's attire must fit the activity - never show a character fully dressed in street clothes while showering or in a bathtub. In these scenes, the signature-outfit anchor is replaced with scene-appropriate covering: a towel wrapped around the body or on the hair, a bathrobe, swimwear, or steam / frosted glass / above-the-shoulders framing. Keep the other appearance anchors (hairstyle, hair color, eye color, build).
- MAX 800 characters total.`;
var standing = "\u53EA\u753B\u4E00\u4F4D\u89D2\u8272\uFF0C\u4ECE\u5934\u5230\u811A\u5B8C\u6574\u5165\u955C\u3002\u4F7F\u7528\u7EAF\u767D\u80CC\u666F\u548C\u67D4\u548C\u5747\u5300\u7684\u68DA\u62CD\u5149\u3002";
var portrait = [
  "\u7A7F\u7740\u672C\u6B21\u6307\u5B9A\u7684\u8863\u670D\u3002\u9009\u62E9\u89D2\u8272\u5E38\u670D\u65F6\uFF0C\u91C7\u7528\u89D2\u8272\u8D44\u6599\u4E2D\u7684\u539F\u670D\u88C5\u3002",
  "\u4E0A\u88C5\u5DF2\u8131\u6389\uFF0C\u4FDD\u7559\u5185\u886C\u3001\u4E0B\u88C5\u548C\u5185\u88E4\u3002",
  "\u53EA\u7A7F\u672C\u6B21\u6307\u5B9A\u7684\u5185\u8863\uFF0C\u5185\u88E4\u4E3A\u4E09\u89D2\u6B3E\u3002",
  "\u4EC5\u7A7F\u4E09\u89D2\u5185\u88E4\uFF0C\u4E0A\u534A\u8EAB\u88F8\u9732\u3002",
  "\u89D2\u8272\u4EE5\u56DB\u5206\u4E4B\u4E09\u4FA7\u8EAB\u7AD9\u7ACB\uFF0C\u62CD\u5230\u5934\u9876\u548C\u8D64\u811A\u3002\u4E00\u5C0F\u7247\u7834\u5E03\u62AB\u5728\u80A9\u4E0A\uFF0C\u53CC\u624B\u6525\u4F4F\u6BDB\u8FB9\u62C9\u5230\u8EAB\u524D\uFF0C\u7F9E\u6DA9\u5730\u8BD5\u56FE\u906E\u6321\u3002\u7834\u5E03\u4E0B\u65B9\u7684\u80F8\u90E8\u548C\u751F\u6B96\u5668\u5B8C\u5168\u9732\u51FA\u3002\u80A9\u8180\u5185\u6536\uFF0C\u4E00\u4FA7\u819D\u76D6\u5411\u91CC\uFF0C\u8138\u988A\u6CDB\u7EA2\uFF0C\u5634\u5507\u5FAE\u5F20\uFF0C\u89C6\u7EBF\u907F\u5411\u4E00\u65C1\u3002",
  "\u5168\u8EAB\u88F8\u4F53\uFF0C\u80F8\u90E8\u548C\u751F\u6B96\u5668\u53EF\u89C1\u3002",
  "\u5168\u8EAB\u88F8\u4F53\uFF0C\u4EE5\u56DB\u5206\u4E4B\u4E09\u4FA7\u8EAB\u7AD9\u7ACB\uFF0C\u53CC\u811A\u7565\u5206\u5F00\u3002\u9ED1\u8272\u9879\u5708\u7CFB\u5728\u9888\u90E8\uFF0C\u53CC\u624B\u5728\u80F8\u524D\uFF0C\u624B\u94D0\u4E4B\u95F4\u6709\u4E00\u622A\u77ED\u94FE\uFF0C\u811A\u9563\u7531\u94C1\u94FE\u76F8\u8FDE\u3002\u8868\u60C5\u7F9E\u607C\u800C\u5014\u5F3A\u3002"
];
var clothedAftermath = "\u7CBE\u6DB2\u9644\u7740\u5728\u5269\u4F59\u8863\u7269\u7684\u5916\u4FA7\u548C\u88F8\u9732\u7684\u76AE\u80A4\u4E0A\uFF0C\u90E8\u5206\u6CBF\u5927\u817F\u6EF4\u843D\u3002";
var nudeAftermath = "\u88F8\u9732\u7684\u4E73\u5934\u548C\u5916\u9634\u6CBE\u6709\u6D53\u7A20\u7684\u767D\u8272\u7CBE\u6DB2\uFF0C\u6CBF\u5927\u817F\u6EF4\u4E0B\uFF0C\u5728\u811A\u8FB9\u5730\u9762\u5F62\u6210\u5C0F\u6EE9\u3002\u7537\u6027\u89D2\u8272\u5BF9\u5E94\u63CF\u5199\u80F8\u90E8\u4E0E\u9634\u830E\u3002";
var STUDIO_DEFAULTS = {
  rules,
  parameters: {},
  templates: {
    ...Object.fromEntries(portrait.map((scene, level2) => ["portrait-" + level2, standing + scene])),
    ...Object.fromEntries(portrait.map((_, level2) => ["portrait-" + level2 + "-aftermath", level2 < 5 ? clothedAftermath : nudeAftermath])),
    "property-2": "\u7528\u672C\u6B21\u5730\u5757\u7684\u573A\u666F\u3001\u9053\u5177\u548C\u62CD\u6444\u8303\u56F4\u62CD\u4E00\u5F20\u6293\u62CD\u3002\u6CBF\u7528\u5361\u7247\u91CC\u7684\u52A8\u4F5C\u548C\u8868\u60C5\uFF0C\u6309\u5F53\u524D\u8863\u88C5\u8C03\u6574\u6D89\u53CA\u8863\u7269\u7684\u52A8\u4F5C\uFF0C\u53EA\u4F7F\u7528\u4E00\u4E2A\u673A\u4F4D\u3002",
    "property-3": "\u89D2\u8272\u5168\u88F8\uFF0C\u80F8\u90E8\u548C\u751F\u6B96\u5668\u53EF\u89C1\uFF0C\u53CC\u81C2\u4E0E\u8EAF\u5E72\u7559\u51FA\u95F4\u8DDD\u3002\u955C\u5934\u4ECE\u5934\u90E8\u53D6\u5230\u5927\u817F\u4E0A\u6BB5\u3002\u4F7F\u7528\u6307\u5B9A\u7684\u5730\u5757\u573A\u666F\uFF0C\u7F3A\u7701\u65F6\u4F7F\u7528\u6696\u7425\u73C0\u706F\u7167\u4EAE\u7684\u591C\u5E97\u5305\u53A2\u3002",
    camera: "\u6CBF\u7528\u5F53\u524D\u5730\u5757\u7684\u573A\u666F\u548C\u9053\u5177\uFF0C\u7528\u4E00\u4E2A\u8FDE\u8D2F\u7684\u673A\u4F4D\u6293\u62CD\u3002\u4FDD\u7559\u672C\u6B21\u8863\u88C5\u5BF9\u5E94\u7684\u906E\u6321\u8303\u56F4\uFF0C\u63CF\u5199\u89D2\u8272\u60CA\u8BB6\u6216\u7F9E\u6DA9\u7684\u53CD\u5E94\u3002\u5730\u5757\u672A\u6307\u5B9A\u673A\u4F4D\u65F6\u91C7\u7528\u4F4E\u673A\u4F4D\u3002",
    aphrodisiac: "\u5355\u4EBA\u6784\u56FE\u3002\u89D2\u8272\u53CC\u819D\u5206\u5F00\uFF0C\u53CC\u811A\u7740\u5730\uFF0C\u53F3\u624B\u81EA\u6170\uFF0C\u5DE6\u624B\u6491\u5730\u3002\u5199\u6E05\u53EF\u89C1\u90E8\u4F4D\u3001\u88AB\u79FB\u5F00\u7684\u8863\u7269\u4F4D\u7F6E\u548C\u8868\u60C5\uFF0C\u8138\u3001\u53CC\u624B\u548C\u53CC\u811A\u90FD\u5165\u955C\u3002",
    "mail-glamour": "\u4F38\u624B\u4E3E\u76F8\u673A\uFF0C\u4ECE\u6B63\u9762\u81EA\u62CD\u3002\u7A7F\u7740\u89D2\u8272\u8D44\u6599\u4E2D\u7684\u670D\u88C5\uFF0C\u5E26\u7B11\u76F4\u89C6\u955C\u5934\uFF0C\u4ECE\u8138\u90E8\u62CD\u5230\u5927\u817F\u4E0A\u6BB5\u3002",
    "mail-boudoir": "\u4F38\u624B\u4E3E\u76F8\u673A\uFF0C\u4ECE\u6B63\u9762\u81EA\u62CD\u3002\u7A7F\u7740\u6307\u5B9A\u7684\u5185\u8863\uFF0C\u5E26\u6311\u9017\u7684\u7B11\u5BB9\u76F4\u89C6\u955C\u5934\uFF0C\u4ECE\u8138\u90E8\u62CD\u5230\u5927\u817F\u4E0A\u6BB5\u3002",
    "mail-uncovered": "\u4F38\u624B\u4E3E\u76F8\u673A\uFF0C\u4ECE\u6B63\u9762\u62CD\u4E00\u5F20\u88F8\u8EAB\u81EA\u62CD\u3002\u80F8\u90E8\u548C\u751F\u6B96\u5668\u53EF\u89C1\uFF0C\u5E26\u6311\u9017\u7684\u7B11\u5BB9\u76F4\u89C6\u955C\u5934\uFF0C\u4ECE\u8138\u90E8\u62CD\u5230\u5927\u817F\u4E0A\u6BB5\u3002",
    service: "\u6309\u6240\u9009\u52A8\u4F5C\u548C\u955C\u4F4D\u6784\u56FE\uFF0C\u4FDD\u7559\u6BCF\u4F4D\u5165\u955C\u89D2\u8272\u7684\u8FA8\u8BC6\u7279\u5F81\uFF0C\u5199\u6E05\u59FF\u52BF\u548C\u8868\u60C5\u3002\u91C7\u7528\u5355\u4E00\u6A2A\u5411\u955C\u5934\uFF0C\u7B2C\u4E00\u4EBA\u79F0\u573A\u666F\u59CB\u7EC8\u6CBF\u7528\u6307\u5B9A\u7684\u89C6\u89D2\u3002",
    "service-climax": "\u6309\u5B9E\u9645\u52A8\u4F5C\u63CF\u8FF0\u7CBE\u6DB2\u51FA\u73B0\u7684\u4F4D\u7F6E\u548C\u6D41\u52A8\u65B9\u5411\u3002\u63D2\u5165\u52A8\u4F5C\u53EF\u8868\u73B0\u5185\u5C04\u540E\u7684\u72B6\u6001\u3002\u81EA\u5B9A\u4E49\u52A8\u4F5C\u63D0\u4F9B\u4E86\u7ED3\u679C\u53C2\u8003\u65F6\uFF0C\u9075\u5FAA\u8BE5\u53C2\u8003\u548C\u5F53\u524D\u955C\u4F4D\u3002",
    confinement: "\u4F7F\u7528\u9009\u5B9A\u7684\u56DA\u7981\u52A8\u4F5C\u3001\u955C\u4F4D\u548C\u8863\u88C5\uFF0C\u59FF\u52BF\u4E0E\u7EF3\u7D22\u7684\u4F4D\u7F6E\u4FDD\u6301\u4E00\u81F4\u3002\u7528\u6696\u8272\u706F\u5149\u548C\u5355\u4E00\u6A2A\u5411\u955C\u5934\u5C55\u793A\u5165\u955C\u8005\u7684\u8868\u60C5\u3002",
    "confinement-climax": "\u53D7\u56F0\u5973\u6027\u5165\u955C\u65F6\uFF0C\u8868\u73B0\u7CBE\u6DB2\u6CBF\u5979\u7684\u5927\u817F\u5185\u4FA7\u6D41\u4E0B\u3002\u53D7\u56F0\u8005\u5904\u4E8E\u955C\u5934\u5916\u65F6\uFF0C\u6CBF\u7528\u5F53\u524D\u7B2C\u4E00\u4EBA\u79F0\u955C\u4F4D\u3002",
    victory: VICTORY_STUDIO_DESCRIPTION
  }
};
var STUDIO_PROMPT_LIMIT = 14e3;
var STUDIO_PARAMETER_LIMIT = 4e3;
var legacyDefaults = {
  "portrait-0": "e06891a24422ffdef612b1b7d592503a2609e58ee2e93d7ad81d7f2203a54f79",
  "portrait-1": "c4f14e7d5f52822d085f39810fe012b09c784257da0f5b2ef3a62e6490f1fdb5",
  "portrait-2": "5ffd15df7f024d6cdf7bdb8106369f0aef271731704583a246d95eb718e73c70",
  "portrait-3": "f6fb29eb77c03ac68d9a6f6f69bd2d11227947cbbf5c1d33056dfd617bc44ed0",
  "portrait-4": "7fd53ce5d8f4c5a813efd0d95b6c7f22c60eec37cefeac25f90fb45a96b4c462",
  "portrait-5": "2d2f043fd6a675dd295000d91a860b6412b3e1322ba9b2d2e3ba093f76d7caee",
  "portrait-6": "8ee1cb83d88690224282ec64d5ad0a5fcc2176fb46cdffe85991513d303e908e",
  "property-2": "689aea48fd015fa2cfcbf82b51ab02bbbd37d0a6a19e043b404132d3bae22a1f",
  "property-3": "270b95a69e7f7d83d47485dc28af830dbafc30cdcea6fc14cc54c8c7756254d4",
  "camera": "bf4db99bc64fad2bed080b837b449275e2db3884b665612699bb8de5cff354fd",
  "aphrodisiac": "ea55f37e0be78682100b2c0ca3220b33894b1c2c34b9270c29cc00f72168d881",
  "mail-glamour": "ec43ad04ecd0942376a2252168d4d251fb345d3fe593dafae4ab613c50079337",
  "mail-boudoir": "65e3e87db0bde249da644f2a10512792b0e3df813a973a98f1fc4669ee2b5ea6",
  "mail-uncovered": "42ea62b185686a80f902af97dfbb2d167ea306d28d2bdcc841e035e6de617a28",
  "service": "b3505c9c45ad2845c28092e5a6507dd66fbf7bba92b0e87f90f0b79b92ff5a2b",
  "confinement": "7c58a7213346855d64140c67cf132108d109125fe2bb7ad5d5e898adb2bc58d9",
  "victory": "e5ba458324260faf499d5c889e60f4f2e4b03f5ceab6bd16c459e248d001f1f6"
};
function readStudioPromptConfig(stored) {
  const config = studioPromptConfig(stored);
  if (stored.version === void 0) {
    for (const [key, hash] of Object.entries(legacyDefaults)) {
      const previous = stored.templates?.[key];
      if (typeof previous === "string" && createHash("sha256").update(previous.trim()).digest("hex") === hash) {
        config.templates[key] = STUDIO_DEFAULTS.templates[key];
      }
    }
  }
  return config;
}
function readText(value, limit, label) {
  if (typeof value !== "string" || !value.trim() || value.length > limit) {
    throw Object.assign(new Error(label + "\u987B\u4E3A 1 \u81F3 " + limit + " \u4E2A\u5B57\u7B26"), { status: 422 });
  }
  return value.trim();
}
function studioPromptConfig(overrides = {}, base = STUDIO_DEFAULTS) {
  if (!overrides || typeof overrides !== "object" || Array.isArray(overrides)) {
    throw Object.assign(new Error("\u56FA\u5B9A\u63D0\u793A\u8BCD\u914D\u7F6E\u65E0\u6548"), { status: 422 });
  }
  const { rules: rules2, templates, parameters } = overrides;
  if (templates !== void 0 && (!templates || typeof templates !== "object" || Array.isArray(templates))) {
    throw Object.assign(new Error("\u573A\u666F\u6A21\u677F\u65E0\u6548"), { status: 422 });
  }
  if (parameters !== void 0 && (!parameters || typeof parameters !== "object" || Array.isArray(parameters))) {
    throw Object.assign(new Error("\u62FC\u88C5\u63D0\u793A\u8BCD\u65E0\u6548"), { status: 422 });
  }
  const next = { ...base, templates: { ...base.templates }, parameters: { ...base.parameters } };
  if (rules2 !== void 0) next.rules = readText(rules2, STUDIO_PROMPT_LIMIT, "\u5171\u7528\u5199\u8BCD\u89C4\u5219");
  for (const [key, text2] of Object.entries(templates ?? {})) {
    if (!Object.hasOwn(STUDIO_DEFAULTS.templates, key)) {
      throw Object.assign(new Error("\u573A\u666F\u6A21\u677F\u7F16\u53F7\u65E0\u6548"), { status: 422 });
    }
    next.templates[key] = readText(text2, 4e3, "\u573A\u666F\u6A21\u677F");
  }
  for (const [key, text2] of Object.entries(parameters ?? {})) {
    if (!/^(?:clothing|action|coverage|camera|climax)\.[a-z0-9._-]{1,100}$/.test(key) || text2 !== null && (typeof text2 !== "string" || text2.length > STUDIO_PARAMETER_LIMIT)) {
      throw Object.assign(new Error("\u62FC\u88C5\u63D0\u793A\u8BCD\u65E0\u6548"), { status: 422 });
    }
    if (text2 === null) delete next.parameters[key];
    else next.parameters[key] = text2.trim();
  }
  return next;
}
function studioPromptKey(job) {
  if (job.kind === "portrait") return "portrait-" + job.level;
  if (job.kind === "property-photo") return job.camera ? "camera" : "property-2";
  if (job.kind === "solo-photo") return "aphrodisiac";
  if (job.kind === "mail-photo") return "mail-" + job.photoTier;
  if (job.kind === "confinement-photo") return "confinement";
  if (job.kind === "service-photo") return "service";
  return "victory";
}

// src/server.mjs
var seats = ["player", "lan", "fei", "rin"];
var looks = { signature: "", suit: "", rouge: "a red satin dress", noir: "a black lace evening dress" };
var wardrobe = [
  "",
  "She wears a thin undershirt and bottoms, with her outer top removed.",
  "She wears only a bra and triangular-cut briefs.",
  "She wears only triangular-cut briefs. Her breasts and shoulders are bare.",
  "A few scraps of cloth cover parts of her bare body.",
  "She is fully nude, with bare breasts and visible pussy.",
  "She is fully nude with her breasts and vulva visible. A black leather collar circles her neck. Steel handcuffs secure both wrists with a short chain, and a heavy chain joins iron shackles around both ankles."
];
var imageNegative = "text, watermark, collage, child, cropped face, extra limbs";
var victoryImage = {
  width: 1280,
  height: 720,
  negativePrompt: "text, watermark, extra people, duplicate person, cropped face, extra limbs, covered breasts, covered vulva, underwear, mosaic, censor bar"
};
var developerMediaSession = "spring-developer-media";
var developerMediaState = { kind: "developer-media", developerPreview: true, ended: true };
var backgroundNegative = "colored background, blue background, teal background, grey background, gradient backdrop, landscape, scenery, cast shadow";
var upperGarments = "shirt, blouse, bra, top, camisole, tank top, jacket, coat, vest, sweater, hoodie, dress, bodysuit";
var coveredChest = "covered chest, covered breasts, hands covering breasts, hair covering breasts";
var lowerGarments = "lingerie, underwear, underpants, pants, skirt, robe, panties, stockings, covered pelvis";
var nudeNegative = [upperGarments, coveredChest, lowerGarments, "modesty cloth, strategically placed objects, censor bar"].join(", ");
var clothedCamera = [
  "Only her underpants are visible beneath the outer clothes. Her top and bottom outer garments stay on, with her chest covered and her groin covered by the underpants.",
  "The undershirt and bottoms stay on, and the underpants cover the groin.",
  "A candid photograph shows her existing underwear. The underpants still cover the groin.",
  "A candid photograph shows the underpants she is already wearing. The underpants still cover the groin.",
  "A candid photograph catches her existing scraps of cloth in place.",
  "A candid photograph shows her existing nude wardrobe state without clothing."
];
function maleSubject(job, person) {
  if (job.actor === "player") return true;
  const gender = appearanceSource(person);
  return /\b(?:male|man|men|he|his)\b|男性|成年男/i.test(gender) && !/\b(?:female|woman|women|she|her)\b|女性|成年女/i.test(gender);
}
var masculineWords = { She: "He", she: "he", Her: "His", her: "his" };
var subjectWording = (text2, male) => male ? text2.replace(/\b(?:She|she|Her|her)\b/g, (word) => masculineWords[word]) : text2;
var photoOutfit = (job) => job.propertyLevel === 3 ? 5 : job.level;
var photoCoverageKey = (job, male) => (male ? "male" : "female") + "." + photoOutfit(job);
function outfitDescription(job, male) {
  if (male && job.level === 2) return "She wears a thin undershirt and triangular-cut briefs.";
  if (male && job.level === 3) return "She wears only triangular-cut briefs. Her chest and shoulders are bare.";
  if (male && job.level === 5) return "She is fully nude, with no clothes.";
  if (male && job.level === 6) return wardrobe[6].replace("breasts and vulva", "chest and penis");
  return wardrobe[job.level] || (looks[job.look] ? "She wears " + looks[job.look] + "." : "Use the outfit from the character reference.");
}
function sceneParameterFields(job, person) {
  if (job.kind === "victory") return [];
  const template = studioPromptKey(job);
  const male = maleSubject(job, person);
  const gender = male ? "male" : "female";
  const actualLevel = job.kind === "property-photo" ? photoOutfit(job) : job.level;
  let clothing = subjectWording(outfitDescription({ ...job, level: actualLevel }, male), male);
  let outfitKey = actualLevel === 0 ? "outfit." + (job.look ?? "signature") : "wardrobe." + actualLevel;
  const fields = [];
  const field = (key, prefix, text2) => ({ key, prefix, text: text2 });
  if (job.kind === "property-photo") {
    if (job.scenePrompt) fields.push(field(null, "Location reference", job.scenePrompt));
    const rangeKey = photoCoverageKey(job, male);
    const attire = subjectWording(clothedCamera[actualLevel], male) + (actualLevel < 4 ? " The underpants are triangular-cut briefs." : "");
    const custom = job.photoCoverage?.[rangeKey];
    const coverage = custom || [job.photoCoverage?.default, attire].filter(Boolean).join(" ");
    const specialCamera = job.camera && !job.photoCoverage;
    fields.push(field(specialCamera ? "coverage.camera." + rangeKey : null, "Coverage", coverage));
    if (job.photoCoverage?.default || custom) {
      fields.push(field(null, "\u62CD\u6444\u8981\u6C42", "\u62CD\u6444\u8303\u56F4\u6307\u5B9A\u672C\u6B21\u673A\u4F4D\u4E0E\u53D6\u666F\u8FB9\u754C\u3002\u53EA\u5BF9\u5B9E\u9645\u7A7F\u7740\u7684\u8863\u7269\u505A\u6574\u7406\u6216\u79FB\u52A8\u3002" + (custom ? "\u5F53\u524D\u8863\u88C5\u662F\u62CD\u6444\u524D\u7684\u72B6\u6001\uFF0C\u53EF\u89C1\u90E8\u4F4D\u548C\u8863\u7269\u4F4D\u7F6E\u4EE5\u81EA\u5B9A\u4E49\u62CD\u6444\u8303\u56F4\u4E3A\u51C6\u3002" : "")));
    }
  } else if (job.kind === "mail-photo") {
    outfitKey = "mail." + job.photoTier;
    clothing = mailOutfit(job.photoTier, male);
  } else if (job.kind === "solo-photo") {
    fields.push(field("action.solo." + gender + "." + job.level, "Action", soloAction(job.level, male)));
  } else if (job.kind === "confinement-photo") {
    const role = job.subjectIsCaptive ? "captive" : "visitor";
    fields.push(field("action.confinement." + job.pose + "." + role + "." + gender, "Action", confinementAction(job, male)));
  } else if (job.kind === "service-photo") {
    outfitKey = "service";
    clothing = "Use the clothing state specified in the pose reference.";
    const pose = SCENE_POSES[job.pose];
    const phase = job.climax ? "enabled" : "disabled";
    const action = job.pose === "custom" && !job.customPose ? null : intimateScene(job, male);
    fields.push(field("action.service." + job.pose + "." + gender + "." + phase, "Selected action", action));
    if (pose) fields.push(field("camera.service." + job.pose + "." + gender, "Camera reference", subjectWording(pose.camera, male)));
  } else if (job.kind === "portrait" && job.level === 4) {
    outfitKey = "portrait.4";
    clothing = "Only the torn fabric in the scene template remains.";
  }
  if (job.kind === "service-photo" || job.kind === "confinement-photo") {
    const phase = job.climax ? "enabled" : "disabled";
    fields.push(field("climax." + template + "." + phase, "Climax effect", phase));
  }
  return [field("clothing." + template + "." + gender + "." + outfitKey, "Current clothing", clothing), ...fields];
}
function sceneParameters(job, person, overrides) {
  return sceneParameterFields(job, person).flatMap(({ key, prefix, text: text2 }) => {
    const value = overrides[key] ?? text2;
    return value ? [prefix + ": " + value] : [];
  }).join("\n");
}
var validId = (id) => typeof id === "string" && /^[a-z0-9][a-z0-9_-]{0,79}$/i.test(id);
var exists = (file) => fs.access(file).then(() => true, () => false);
function fail(msg, status = 400) {
  throw Object.assign(new Error(msg), { status });
}
var blankPortraitMessage = "\u751F\u6210\u7ED3\u679C\u662F\u4E00\u7247\u7A7A\u767D\uFF0C\u8BF7\u91CD\u8BD5\u7ACB\u7ED8\u3002";
function blankImage(bytes) {
  const { data, width, height } = import_pngjs.default.PNG.sync.read(bytes);
  const low = [255, 255, 255], high = [0, 0, 0];
  const spacing = Math.max(1, Math.floor(Math.min(width, height) / 256));
  for (let y = 0; y < height; y += spacing) {
    for (let x = 0; x < width; x += spacing) {
      const offset = (y * width + x) * 4;
      const alpha = data[offset + 3] / 255;
      for (let channel = 0; channel < 3; channel++) {
        const value = 255 + (data[offset + channel] - 255) * alpha;
        low[channel] = Math.min(low[channel], value);
        high[channel] = Math.max(high[channel], value);
      }
      if (high.some((value, i) => value - low[i] > 12)) return false;
    }
  }
  return true;
}
async function blankPortrait(file) {
  return blankImage(await fs.readFile(file));
}
function mosaicPhoto(image) {
  const { width, height, data } = image;
  const cell = Math.max(8, Math.round(Math.min(width, height) * 0.105));
  for (const [left, top, right, bottom] of [[0.12, 0.32, 0.88, 0.64], [0.16, 0.63, 0.84, 0.98]]) {
    const x0 = Math.floor(width * left), y0 = Math.floor(height * top);
    const x1 = Math.ceil(width * right), y1 = Math.ceil(height * bottom);
    for (let y = y0; y < y1; y += cell) {
      for (let x = x0; x < x1; x += cell) {
        const endX = Math.min(x + cell, x1), endY = Math.min(y + cell, y1);
        const sum = [0, 0, 0, 0], count = (endX - x) * (endY - y);
        for (let row = y; row < endY; row++) {
          for (let i = (row * width + x) * 4; i < (row * width + endX) * 4; i += 4) {
            for (let channel = 0; channel < 4; channel++) sum[channel] += data[i + channel];
          }
        }
        const color = sum.map((value) => Math.round(value / count));
        for (let row = y; row < endY; row++) {
          for (let col = x; col < endX; col++) data.set(color, (row * width + col) * 4);
        }
      }
    }
  }
}
function register({ router, gameDataDir, gameId, db, bridgeTools, imageService, llm }) {
  const running = /* @__PURE__ */ new Map();
  const compacting = /* @__PURE__ */ new Set();
  const albumCleanup = /* @__PURE__ */ new Set();
  const poseDrafts = /* @__PURE__ */ new Set();
  const noteDrafts = /* @__PURE__ */ new Map();
  const libraryFile = path.join(gameDataDir, "property-library.json");
  const studioPromptFile = { keyFile: path.join(gameDataDir, "studio-prompts.json") };
  const backgroundFile = path.join(gameDataDir, "board-background.json");
  let libraryWrites = Promise.resolve();
  let promptWrites = Promise.resolve(), savedStudioPrompts;
  let backgroundWrites = Promise.resolve();
  let propertyDraftBusy = false;
  const queue = [];
  let imageWorking = false;
  function enqueueImage(task, priority, run) {
    queue.push({ task, priority, run });
    drainImages();
  }
  async function drainImages() {
    if (imageWorking) return;
    imageWorking = true;
    try {
      while (queue.length) {
        await Promise.resolve();
        queue.sort((a, b) => a.priority - b.priority);
        const next = queue.shift();
        next.task.startedAt = Date.now();
        await next.run().catch((error) => console.warn("[midnight-street] image job:", error.name));
      }
    } finally {
      imageWorking = false;
    }
  }
  function currentSave() {
    let played, unfinished, finished;
    for (const row of db.list()) {
      if (row.ended || row.sessionId === developerMediaSession) continue;
      const save = db.load(row.sessionId), state = save?.state;
      if (!state?.phase || !state.players?.player) continue;
      if (state.matchId) return save;
      if (state.phase.kind === "finished") {
        finished ??= save;
        continue;
      }
      unfinished ??= save;
      if (state.lastRoll != null || state.round > 1 || state.tradedRound > 0 || state.phase.kind !== "opening") played ??= save;
    }
    return played || unfinished || finished;
  }
  router.get("/current", (_req, res) => {
    const save = currentSave();
    if (!save) return res.json({ slot: null });
    const { sessionId, revision, state } = save;
    res.json({ slot: {
      sessionId,
      revision,
      round: state.round,
      ended: state.phase.kind === "finished",
      guests: seats.slice(1).map((seat) => state.guests?.[seat]?.id).filter(Number.isSafeInteger)
    } });
  });
  router.post("/matches/start", async (req, res) => {
    const { sessionId, revision, state } = req.body ?? {};
    if (!validId(sessionId) || !validId(state?.matchId) || state.round !== 1 || state.phase?.kind !== "ready" || state.ended || !Number.isSafeInteger(revision)) fail("\u65E0\u6548\u7684\u65B0\u5C40");
    const existing = db.load(sessionId);
    if (existing?.state.writeToken && existing.state.writeToken === state.writeToken) return res.json(existing);
    const active = currentSave();
    if (active && active.state.phase.kind !== "finished") {
      if (active.sessionId !== sessionId || active.revision !== revision) fail("\u53E6\u4E00\u7A97\u53E3\u5DF2\u5F00\u59CB\u6216\u66F4\u65B0\u5BF9\u5C40\uFF0C\u8BF7\u91CD\u65B0\u8BFB\u53D6\u5927\u5385", 409);
    } else if (existing || revision !== 0 || sessionId !== "spring-" + state.matchId) {
      fail("\u8BF7\u4ECE\u5927\u5385\u91CD\u65B0\u5F00\u59CB\u5BF9\u5C40", 409);
    }
    if (state.backgroundRecordId && !await savedVictoryURL(validId(state.backgroundRecordId) ? db.load(state.backgroundRecordId) : null)) {
      delete state.backgroundRecordId;
    }
    const latest = currentSave();
    if ((active?.sessionId ?? null) !== (latest?.sessionId ?? null) || active?.revision !== latest?.revision) {
      fail("\u53E6\u4E00\u7A97\u53E3\u5DF2\u5F00\u59CB\u6216\u66F4\u65B0\u5BF9\u5C40\uFF0C\u8BF7\u91CD\u65B0\u8BFB\u53D6\u5927\u5385", 409);
    }
    res.json(db.write(sessionId, TITLE, state, revision));
  });
  function recordSave(sessionId) {
    if (!validId(sessionId)) fail("\u65E0\u6548\u7684\u5BF9\u5C40\u7F16\u53F7");
    if (sessionId === developerMediaSession) fail("\u5BF9\u5C40\u8BB0\u5F55\u4E0D\u5B58\u5728", 404);
    const saved = db.load(sessionId);
    if (saved?.state.kind !== "match-result") fail("\u5BF9\u5C40\u8BB0\u5F55\u4E0D\u5B58\u5728", 404);
    return saved;
  }
  function victoryContext(save) {
    return context(save, "victory", { kind: "victory", ...save.state.victory });
  }
  async function savedVictoryURL(save) {
    if (save?.sessionId === developerMediaSession || save?.state.kind !== "match-result" || !save.state.victory) return null;
    const c = victoryContext(save);
    const files = [
      ...save.state.victory.status === "ready" ? [save.state.victory.url] : [],
      c.url((await manifest(c)).preview),
      save.state.victory.url
    ];
    for (const url of files) {
      const file = url?.split("/").pop();
      if (file && /^[\w-]+\.png$/.test(file) && url === c.url(file) && await exists(path.join(c.dir, file))) return url;
    }
    return null;
  }
  async function victoryStatus(save) {
    if (!save.state.victory) return null;
    if (save.state.victory.status === "ready" && await savedVictoryURL(save)) return { ...save.state.victory };
    if (compacting.has(save.sessionId)) return { ...save.state.victory };
    const result = await artStatus(victoryContext(save));
    return { ...save.state.victory, ...result };
  }
  async function publicRecord(save) {
    const { kind, ended, matchId, round, winner, winnerName, completedAt, headline, lastVolunteer, rows } = save.state;
    const [victory, album] = await Promise.all([victoryStatus(save), publicAlbum(save)]);
    return {
      kind,
      ended,
      matchId,
      round,
      winner,
      winnerName,
      completedAt,
      headline,
      lastVolunteer,
      rows,
      sessionId: save.sessionId,
      cast: save.state.cast?.map(({ name }, index) => ({ name, seat: seats[index + 1] })),
      victory,
      album
    };
  }
  async function publicAlbum(save) {
    return Promise.all((save.state.album ?? []).map(async ({ job, ...photo }) => {
      const c = context(save, photo.id, job);
      const status = job.status === "queued" ? await artStatus(c, job.kind === "mail-photo" ? 20 : 12) : { status: job.status, error: job.error };
      const file = typeof job.url === "string" ? job.url.split("/").pop() : "";
      const url = /^[\w-]+\.png$/.test(file) && c.url(file) === job.url && await exists(path.join(c.dir, file)) ? job.url : null;
      return { ...photo, ...status, url: status.url ?? url };
    }));
  }
  function resumeAlbum(save) {
    if (albumCleanup.has(save.sessionId) || !save.state.album?.some((photo) => photo.job.status === "queued")) return;
    albumCleanup.add(save.sessionId);
    void publicAlbum(save).then(() => enqueueImage({}, 30, () => discardPlayMedia(save))).catch(() => albumCleanup.delete(save.sessionId));
  }
  async function discardPlayMedia(save) {
    const { sessionId } = save;
    const current = db.load(sessionId);
    if (current?.state.kind !== "match-result" || current.state.matchId !== save.state.matchId) return;
    const dir = path.join(gameDataDir, sessionId);
    try {
      const stat = await fs.lstat(dir);
      if (!stat.isDirectory() || stat.isSymbolicLink()) return;
      const victory = await savedVictoryURL(current);
      const kept = new Set(victory ? [victory.split("/").pop()] : []);
      const priorVictory = current.state.victory?.url?.split("/").pop();
      if (priorVictory) kept.add(priorVictory);
      const privateFiles = /* @__PURE__ */ new Set();
      for (const { id, job } of current.state.album ?? []) {
        const c = context(current, id, job), m = await manifest(c);
        const file = job.url?.split("/").pop();
        for (const name of [file, m.source, m.preview]) {
          if (typeof name === "string" && /^[\w-]+\.png$/.test(name)) kept.add(name);
        }
        for (const name of [c.keyFile, c.requestFile, c.original]) privateFiles.add(name);
      }
      async function trimPrivate(folder) {
        for (const entry of await fs.readdir(folder, { withFileTypes: true })) {
          const file = path.join(folder, entry.name);
          if (entry.isDirectory()) await trimPrivate(file);
          else if (!privateFiles.has(file)) await fs.rm(file, { force: true });
        }
      }
      const entries = await fs.readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.name === "private" && entry.isDirectory() && !entry.isSymbolicLink()) {
          if (privateFiles.size) await trimPrivate(path.join(dir, "private"));
          else await fs.rm(path.join(dir, "private"), { recursive: true, force: true });
        } else if (entry.isFile() && /^[\w-]+\.png$/.test(entry.name) && !kept.has(entry.name)) {
          await fs.rm(path.join(dir, entry.name), { force: true });
        }
      }
    } catch (error) {
      if (error.code !== "ENOENT") console.warn("[midnight-street] match media cleanup:", error.code);
    }
  }
  router.post("/records/complete", async (req, res) => {
    const { sessionId, revision, state } = req.body ?? {};
    if (!validId(sessionId) || !validId(state?.matchId) || !validId(state?.writeToken) || !Number.isSafeInteger(revision)) fail("\u65E0\u6548\u7684\u7ED3\u7B97\u7F16\u53F7");
    if (sessionId === developerMediaSession) fail("\u5BF9\u5C40\u8BB0\u5F55\u4E0D\u5B58\u5728", 404);
    const previous = db.load(sessionId);
    if (previous?.state.matchId !== state.matchId) fail("\u8FD9\u5C40\u5DF2\u66F4\u6362", 409);
    if (previous.state.kind === "match-result") {
      if (previous.state.writeToken !== state.writeToken) fail("\u8FD9\u5C40\u5DF2\u7ECF\u7ED3\u7B97", 409);
      return res.json(previous);
    }
    if (previous.revision !== revision) fail("\u5BF9\u5C40\u5DF2\u5728\u5176\u4ED6\u7A97\u53E3\u66F4\u65B0", 409);
    const winner = state.winner;
    if (state.phase?.kind !== "finished" || !state.ended || !seats.includes(winner) || !Number.isSafeInteger(state.round) || state.round < 1 || winner !== "player" || !seats.every((seat) => state.players?.[seat] && state.guests?.[seat]) || !seats.slice(1).every((seat) => state.players[seat].training >= 100)) {
      fail("\u672C\u5C40\u5C1A\u672A\u5B8C\u6210", 409);
    }
    const selection = state.victoryLine;
    const line = winner === "player" && (!Number.isInteger(selection) || !VICTORY_LINES[selection]) ? randomInt(VICTORY_LINES.length) : selection;
    const snapshot = matchRecord(state, Date.now(), line);
    compacting.add(sessionId);
    let saved;
    try {
      saved = db.write(sessionId, "\u7B2C " + snapshot.round + " \u591C \xB7 " + snapshot.winnerName + "\u83B7\u80DC", snapshot, revision);
      if (snapshot.album.some((photo) => photo.job.status === "queued")) {
        resumeAlbum(saved);
      } else await discardPlayMedia(saved);
    } finally {
      compacting.delete(sessionId);
    }
    void victoryStatus(saved).catch(() => {
    });
    res.json(saved);
  });
  router.get("/records", async (_req, res) => {
    const records = [];
    for (const row of db.list()) {
      if (row.ended === false || row.sessionId === developerMediaSession) continue;
      const saved = db.load(row.sessionId);
      if (saved?.state.kind !== "match-result") continue;
      const { completedAt, round, winnerName } = saved.state;
      void victoryStatus(saved).catch(() => {
      });
      resumeAlbum(saved);
      records.push({ id: row.sessionId, completedAt, round, winnerName });
    }
    records.sort((a, b) => b.completedAt - a.completedAt || b.id.localeCompare(a.id));
    res.json({ records });
  });
  router.get("/records/:id", async (req, res) => {
    const save = recordSave(req.params.id);
    resumeAlbum(save);
    res.json(await publicRecord(save));
  });
  router.post("/records/:id/victory", async (req, res) => {
    const saved = recordSave(req.params.id);
    if (!saved.state.victory) fail("\u8BE5\u5C40\u6CA1\u6709\u80DC\u5229\u56FE", 409);
    const current = await victoryStatus(saved);
    if (!["ready", "error"].includes(current.status) || current.attempt !== req.body?.attempt) fail("\u80DC\u5229\u56FE\u5DF2\u7ECF\u5728\u751F\u6210", 409);
    const redraw = req.body?.mode === "redraw";
    const nextJob = {
      status: "queued",
      attempt: current.attempt + 1,
      promptVersion: redraw ? VICTORY_PROMPT_VERSION : saved.state.victory.promptVersion,
      ...current.url ? { url: current.url } : {}
    };
    const next = { ...saved.state, victory: nextJob };
    const updated = db.write(saved.sessionId, saved.title, next, saved.revision);
    res.json(await publicRecord(updated));
  });
  router.get("/board-background", async (_req, res) => {
    const { recordId } = await manifest({ keyFile: backgroundFile });
    const items = await Promise.all(db.list().filter((row) => row.ended).map(async ({ sessionId }) => {
      const saved = db.load(sessionId);
      const url = await savedVictoryURL(saved);
      if (!url) return null;
      const { winnerName, round, completedAt } = saved.state;
      const thumbnail = "/api/games/" + gameId + "/ext/board-background/" + sessionId + "/thumbnail?v=" + path.basename(url);
      return { id: sessionId, winnerName, round, completedAt, url, thumbnail };
    }));
    const options = items.filter(Boolean).sort((a, b) => b.completedAt - a.completedAt);
    res.json({ options, recordId: options.some((item) => item.id === recordId) ? recordId : null });
  });
  router.get("/board-background/:id", async (req, res) => {
    res.json({ url: await savedVictoryURL(validId(req.params.id) ? db.load(req.params.id) : null) });
  });
  router.get("/board-background/:id/thumbnail", async (req, res) => {
    const save = recordSave(req.params.id), url = await savedVictoryURL(save);
    if (!url) fail("\u80CC\u666F\u56FE\u7247\u4E0D\u5B58\u5728", 404);
    const c = victoryContext(save);
    const source = import_pngjs.default.PNG.sync.read(await fs.readFile(path.join(c.dir, assetName(c, url))));
    const width = Math.min(320, source.width), height = Math.max(1, Math.round(source.height * width / source.width));
    const thumbnail = new import_pngjs.default.PNG({ width, height });
    for (let y = 0; y < height; y++) {
      const row = Math.floor(y * source.height / height) * source.width;
      for (let x = 0; x < width; x++) {
        const offset = (row + Math.floor(x * source.width / width)) * 4;
        source.data.copy(thumbnail.data, (y * width + x) * 4, offset, offset + 4);
      }
    }
    res.setHeader("Cache-Control", "private, max-age=3600");
    res.type("png").send(import_pngjs.default.PNG.sync.write(thumbnail));
  });
  router.post("/board-background", async (req, res) => {
    const recordId = req.body?.recordId ?? null;
    if (recordId !== null && !await savedVictoryURL(recordSave(recordId))) fail("\u80DC\u5229\u56FE\u5C1A\u672A\u5C31\u7EEA", 409);
    const write = backgroundWrites.then(() => saveMeta({ keyFile: backgroundFile }, { recordId }));
    backgroundWrites = write.catch(() => {
    });
    await write;
    res.json({ recordId });
  });
  router.get("/property-library", async (_req, res) => {
    const data = await manifest({ keyFile: libraryFile });
    res.json(normalizePropertyLibrary(data));
  });
  router.post("/property-library", async (req, res) => {
    let library;
    try {
      library = normalizePropertyLibrary(req.body);
    } catch (error) {
      fail(error.message, 422);
    }
    const write = libraryWrites.then(() => saveMeta({ keyFile: libraryFile }, library));
    libraryWrites = write.catch(() => {
    });
    await write;
    res.json(library);
  });
  router.post("/property-library/photo-prompts", async (req, res) => {
    const edits = req.body;
    if (!edits || typeof edits !== "object" || Array.isArray(edits)) fail("\u5730\u4EA7\u5361\u63D0\u793A\u8BCD\u65E0\u6548", 422);
    const write = libraryWrites.then(async () => {
      const library = normalizePropertyLibrary(await manifest({ keyFile: libraryFile }));
      for (const [id, change] of Object.entries(edits)) {
        const card = propertyCardAt(library, id);
        if (!card) fail("\u627E\u4E0D\u5230\u5730\u4EA7\u5361", 404);
        const edit = typeof change === "string" ? { photoPrompt: change } : change;
        if (!edit || typeof edit !== "object" || Array.isArray(edit)) fail("\u5730\u4EA7\u5361\u63D0\u793A\u8BCD\u65E0\u6548", 422);
        const { photoPrompt: scene = card.photoPrompt, photoCoverage } = edit;
        if (photoCoverage !== void 0 && (!photoCoverage || typeof photoCoverage !== "object" || Array.isArray(photoCoverage))) {
          fail("\u5730\u4EA7\u5361\u62CD\u6444\u8303\u56F4\u65E0\u6548", 422);
        }
        try {
          library.propertyCards[id] = normalizePropertyCard({
            ...card,
            photoPrompt: scene,
            ...photoCoverage === void 0 ? {} : { photoCoverage: { ...card.photoCoverage, ...photoCoverage } }
          });
        } catch (error) {
          fail(error.message, 422);
        }
      }
      await saveMeta({ keyFile: libraryFile }, library);
      return library;
    });
    libraryWrites = write.catch(() => {
    });
    res.json(await write);
  });
  function studioPrompts() {
    return savedStudioPrompts ??= manifest(studioPromptFile).then(readStudioPromptConfig).catch((error) => {
      savedStudioPrompts = void 0;
      throw error;
    });
  }
  function studioSnapshot(draft) {
    if (draft !== void 0) studioPromptConfig(draft);
    return studioPrompts().then((config) => ({ config: draft === void 0 ? config : studioPromptConfig(draft, config) }), (error) => ({ error }));
  }
  async function snapshotConfig(snapshot) {
    const { config, error } = await snapshot;
    if (error) throw error;
    return config;
  }
  router.get("/studio-prompts", async (_req, res) => res.json({ config: await studioPrompts(), defaults: STUDIO_DEFAULTS }));
  router.post("/studio-prompts", async (req, res) => {
    studioPromptConfig(req.body);
    const write = promptWrites.then(async () => {
      const patch = studioPromptConfig(req.body, await studioPrompts());
      const rules2 = patch.rules === STUDIO_DEFAULTS.rules ? void 0 : patch.rules;
      const templates = Object.fromEntries(Object.entries(patch.templates).filter(([key, text2]) => text2 !== STUDIO_DEFAULTS.templates[key]));
      await saveMeta(studioPromptFile, { version: 1, rules: rules2, templates, parameters: patch.parameters });
      savedStudioPrompts = Promise.resolve(patch);
      return patch;
    });
    promptWrites = write.catch(() => {
    });
    res.json({ config: await write });
  });
  router.post("/property-draft", async (req, res) => {
    if (propertyDraftBusy) fail("\u5DF2\u6709\u5730\u4EA7\u5361\u6B63\u5728\u751F\u6210", 409);
    propertyDraftBusy = true;
    try {
      res.json(await generatePropertyCard(llm, req.body?.theme));
    } catch {
      fail("\u672A\u80FD\u751F\u6210\u6709\u6548\u7684\u5730\u4EA7\u5361\uFF0C\u53EF\u91CD\u8BD5\u6216\u624B\u586B\u3002", 422);
    } finally {
      propertyDraftBusy = false;
    }
  });
  router.get("/stickers", async (req, res) => {
    const roster = await bridgeTools.call("get_characters");
    try {
      res.json(await readStickerPacks(req.socket?.localPort, roster));
    } catch {
      fail("\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u90BB\u820D\u8868\u60C5\u5305", 502);
    }
  });
  function savedMatch({ sessionId, matchId } = {}) {
    if (!validId(sessionId)) fail("\u65E0\u6548\u7684\u5BF9\u5C40\u7F16\u53F7");
    if (sessionId === developerMediaSession) fail("\u5BF9\u5C40\u4E0D\u5B58\u5728", 404);
    const save = db.load(sessionId);
    if (!save || save.state.matchId !== (matchId ?? void 0)) fail("\u8FD9\u5C40\u5DF2\u66F4\u6362\uFF0C\u8BF7\u56DE\u5927\u5385\u91CD\u65B0\u8FDB\u5165", 409);
    return save;
  }
  async function draftPose(description, draftKey, keys) {
    description = typeof description === "string" ? description.trim() : "";
    if (!description || description.length > CUSTOM_SCENE_DESCRIPTION_LIMIT) {
      fail("\u52A8\u4F5C\u63CF\u8FF0\u9700\u4E3A 1 \u81F3 " + CUSTOM_SCENE_DESCRIPTION_LIMIT + " \u4E2A\u5B57\u7B26");
    }
    if (poseDrafts.has(draftKey)) fail("\u52A8\u4F5C\u6B63\u5728\u751F\u6210\uFF0C\u8BF7\u7A0D\u7B49", 409);
    poseDrafts.add(draftKey);
    let pose;
    try {
      const raw = await generateCustomScenePoseDraft(llm, description, { keys });
      pose = normalizeCustomScenePose(raw, { description, keys });
    } catch (error) {
      if (error?.status === 403) throw error;
      const failure = Object.assign(new Error("\u52A8\u4F5C\u751F\u6210\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5"), { status: 502, gameMessage: "\u52A8\u4F5C\u751F\u6210\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5" });
      throw failure;
    } finally {
      poseDrafts.delete(draftKey);
    }
    if (!pose) fail("\u52A8\u4F5C\u9884\u89C8\u7F3A\u5C11\u6709\u6548\u7684\u955C\u4F4D\u6216\u52A8\u4F5C\u6807\u7B7E\uFF0C\u8BF7\u6362\u4E2A\u63CF\u8FF0\u518D\u8BD5", 422);
    return pose;
  }
  router.post("/scene-pose", async (req, res) => {
    const body = req.body || {}, save = savedMatch(body);
    const { sessionId, state } = save, phase = state.phase;
    if (phase?.kind !== "private-scene-setup" || phase.service !== "intimate" || phase.buyer !== "player" && !(phase.contract && phase.seller === "player")) {
      fail("\u8BF7\u5148\u8FDB\u5165\u4EB2\u5BC6\u573A\u666F\u8BBE\u7F6E", 409);
    }
    const draftKey = sessionId + "/" + (state.matchId ?? "legacy");
    const keys = [.../* @__PURE__ */ new Set([...SCENE_POSE_KEYS, ...Object.values(state.art ?? {}).map((job) => job.customPose?.key).filter(Boolean)])];
    const pose = await draftPose(body.description, draftKey, keys);
    const latest = savedMatch(body).state;
    if (latest.round !== state.round || latest.phase.kind !== phase.kind || latest.phase.seller !== phase.seller || latest.phase.buyer !== phase.buyer || latest.phase.price !== phase.price || latest.phase.service !== phase.service) {
      fail("\u5F53\u524D\u573A\u666F\u5DF2\u5207\u6362\uFF0C\u8BF7\u91CD\u65B0\u751F\u6210\u52A8\u4F5C", 409);
    }
    res.json({ pose });
  });
  router.post("/records/:id/scene-pose", async (req, res) => {
    const save = recordSave(req.params.id);
    if (save.state.winner !== "player") fail("\u8FD9\u5C40\u6CA1\u6709\u80DC\u5229\u540E\u7684\u670D\u52A1", 409);
    const pose = await draftPose(req.body?.description, save.sessionId + "/bonus", SCENE_POSE_KEYS);
    recordSave(req.params.id);
    res.json({ pose });
  });
  router.get("/media-options", async (_req, res) => {
    res.json({ studio: hasStudio(), refinement: !!imageService.refinementAvailable && await imageService.refinementAvailable() });
  });
  router.post("/mail-note", async (req, res) => {
    const body = req.body ?? {}, save = savedMatch(body);
    const mail = save.state.mail?.find((entry) => entry.id === body.key);
    if (!mail || !validId(mail.id) || !seats.slice(1).includes(mail.actor)) fail("\u5199\u771F\u79C1\u4FE1\u4E0D\u5B58\u5728", 404);
    const attempt = mail.noteAttempt ?? 0;
    if (attempt !== body.attempt) fail("\u7559\u8A00\u5DF2\u66F4\u65B0", 409);
    if (mail.note || mail.noteError) return res.json({ note: mail.note ?? null });
    const storage = context(save, mail.id, { kind: "mail-note" });
    const file = { keyFile: path.join(storage.privateDir, mail.id + "-note-" + attempt + ".json") };
    const cached = await manifest(file);
    if (Object.hasOwn(cached, "note")) return res.json(cached);
    const token = storage.id + "-note-" + attempt;
    if (!noteDrafts.has(token)) {
      const flight = writeMailNote(save, mail, file).finally(() => noteDrafts.delete(token));
      noteDrafts.set(token, flight);
    }
    res.json(await noteDrafts.get(token));
  });
  async function writeMailNote(save, mail, file) {
    const person = save.state.guests[mail.actor];
    const past = save.state.mail.filter((entry) => entry.actor === mail.actor && entry.id !== mail.id && entry.note).slice(-5).map((entry) => entry.note);
    let note = null;
    try {
      const text2 = await llm.chat([
        { role: "system", content: "\u4E3A\u53D1\u4EF6\u4EBA\u5199\u4E00\u6761\u5199\u771F\u79C1\u4FE1\u3002\u6309\u89D2\u8272\u6027\u683C\u548C\u6863\u4F4D\u5199\u4E00\u53E5\u4E2D\u6587\uFF0C\u7528\u7B2C\u4E00\u4EBA\u79F0\u9080\u8BF7\u4F60\u89E3\u9501\u6216\u67E5\u770B\u8FD9\u5F20\u7167\u7247\u3002\u4E0D\u5F97\u590D\u7528\u8FC7\u53BB\u7684\u8BDD\uFF0C60 \u5B57\u4EE5\u5185\u3002\u4E0D\u8981\u5047\u88C5\u5DF2\u4ED8\u6B3E\u6216\u5DF2\u770B\u8FC7\u3002\u53EA\u8F93\u51FA JSON \u5BF9\u8C61\uFF0C\u5B57\u6BB5 text\u3002" },
        { role: "user", content: JSON.stringify({
          name: person.name,
          persona: person.persona,
          photo: PHOTO_TIERS[mail.photoTier].label,
          night: mail.night,
          free: !!mail.unlockedFree,
          previous: past
        }) }
      ], { responseFormat: "json", temperature: 0.9 }, { signal: AbortSignal.timeout(12e3) });
      const raw = String(text2 ?? "").trim().replace(/^\x60{3}(?:json)?\s*([\s\S]*?)\s*\x60{3}$/i, "$1");
      const phrase = JSON.parse(raw)?.text?.trim();
      if (typeof phrase === "string" && phrase.length <= 100 && phrase && !/[\r\n]/.test(phrase) && !past.includes(phrase)) note = phrase;
    } catch {
    }
    const latest = db.load(save.sessionId)?.state;
    const current = latest?.mail?.find((entry) => entry.id === mail.id);
    if (latest?.matchId === save.state.matchId && current && (current.noteAttempt ?? 0) === (mail.noteAttempt ?? 0)) {
      await fs.mkdir(path.dirname(file.keyFile), { recursive: true });
      await saveMeta(file, { note });
    }
    return { note };
  }
  function context(save, key, job) {
    const { sessionId, state } = save, scope = state.matchId;
    if (scope && !validId(scope)) fail("\u65E0\u6548\u7684\u5BF9\u5C40\u6807\u8BC6");
    const dir = path.join(gameDataDir, sessionId);
    const privateDir = job.kind === "victory" ? path.join(dir, "victory-private") : scope && scope !== "legacy" ? path.join(dir, "private", scope) : path.join(dir, "private");
    const version = job.kind === "victory" && Number.isSafeInteger(job.promptVersion) && job.promptVersion >= 2 ? "-v" + job.promptVersion : ["property-photo", "solo-photo"].includes(job.kind) && job.renderVersion === 1 ? "-v1" : "";
    const attempt = job.attempt;
    const cacheKey = key + version + (Number.isSafeInteger(attempt) && attempt > 0 ? "-attempt-" + attempt : "");
    return {
      sessionId,
      key,
      save,
      job,
      dir,
      privateDir,
      keyFile: path.join(privateDir, cacheKey + ".json"),
      original: path.join(privateDir, cacheKey + ".png"),
      requestFile: path.join(privateDir, key + version + "-request.json"),
      id: sessionId + "/" + (scope ?? "legacy") + "/" + cacheKey,
      url: (file) => "/game-media/" + gameId + "/" + sessionId + "/" + file
    };
  }
  async function manifest(c) {
    try {
      return JSON.parse(await fs.readFile(c.keyFile, "utf8"));
    } catch (e) {
      if (e.code === "ENOENT") return {};
      throw e;
    }
  }
  async function saveMeta(c, m) {
    const tmp = c.keyFile + "." + randomUUID() + ".tmp";
    await fs.writeFile(tmp, JSON.stringify(m));
    for (const retryDelay of [10, 20, 40, 80, 0]) {
      try {
        await fs.rename(tmp, c.keyFile);
        return;
      } catch (error) {
        if (!retryDelay || !["EPERM", "EBUSY"].includes(error.code)) {
          await fs.rm(tmp, { force: true }).catch(() => {
          });
          throw error;
        }
        await delay(retryDelay);
      }
    }
  }
  function assetName(c, url) {
    const name = String(url || "").split("/").pop();
    if (!/^[\w-]+\.png$/.test(name) || c.url(name) !== url) fail("\u751F\u6210\u670D\u52A1\u8FD4\u56DE\u4E86\u65E0\u6548\u56FE\u7247", 502);
    return name;
  }
  function currentArt(c) {
    const save = db.load(c.sessionId);
    const state = save?.state;
    const job = c.job.kind === "victory" ? state?.victory : state?.kind === "match-result" ? state.album?.find((photo) => photo.id === c.key)?.job : state?.art?.[c.key];
    return save && save.state.matchId === c.save.state.matchId && job?.status === "queued" && (job.attempt ?? 0) === (c.job.attempt ?? 0);
  }
  async function studioCharacter(person) {
    let appearance = appearanceSource(person);
    if (Number.isSafeInteger(person.id) && bridgeTools) {
      let role;
      try {
        role = await bridgeTools.call("get_character_profile", { characterId: person.id });
      } catch {
      }
      const current = profileAppearance(role);
      if (current) appearance = [String(role.base_prompt ?? "").split(/\r?\n/, 1)[0].trim(), current].filter(Boolean).join("\n").slice(0, 2400);
    }
    return { id: person.id, name: String(person.name ?? "\u90BB\u820D\u89D2\u8272").slice(0, 100), appearance };
  }
  function hasStudio() {
    return typeof imageService.prepareStudioPrompt === "function" && typeof imageService.renderStudioImage === "function";
  }
  async function writeImagePrompt(job, people, config, task, image) {
    if (job.kind === "victory" && people.length !== 3) fail("\u7ED3\u7B97\u56FE\u9700\u8981\u4E09\u4F4D\u90BB\u820D\u89D2\u8272", 422);
    const cast = await Promise.all(people.map(studioCharacter));
    const key = studioPromptKey(job);
    const effect = studioEffectKey(key, job);
    const description = [config.templates[key], config.templates[effect], sceneParameters(job, cast[0], config.parameters)].filter(Boolean).join("\n\n");
    const native = hasStudio();
    const references = cast.map((person) => "[" + person.name + "]\n" + person.appearance);
    const request = { rules: config.rules, instruction: description, characters: cast.map((person) => person.name), references };
    const trace = task?.purpose === "developer" ? (update) => {
      task.details.studio = { ...task.details.studio, ...update };
    } : void 0;
    if (trace) {
      task.details = {
        route: native ? "\u56FE\u7247\u5B9E\u9A8C\u5BA4" : "llm:chat \xB7 image:generate",
        width: image.width,
        height: image.height,
        studio: { request, provider: native ? "studio" : "sdk", reused: false }
      };
    }
    let prepared;
    try {
      if (native) {
        prepared = await imageService.prepareStudioPrompt({ description, rules: config.rules, cast, onStudioTrace: trace });
      } else {
        const instruction = "\u3010\u753B\u9762\u63CF\u8FF0\u3011\n" + description + "\n\n\u3010\u5F53\u524D\u4EFB\u52A1\u3011\n\u6839\u636E\u753B\u9762\u63CF\u8FF0\u548C\u89D2\u8272\u8D44\u6599\uFF0C\u8F93\u51FA\u4E00\u6BB5\u82F1\u6587\u751F\u56FE\u63D0\u793A\u8BCD\u3002\u53EA\u8F93\u51FA\u63D0\u793A\u8BCD\u6B63\u6587\u3002";
        trace?.({ request: { ...request, instruction } });
        const messages = [
          { role: "system", content: "\u3010\u751F\u56FE\u89C4\u5219\u3011\n" + config.rules },
          { role: "system", content: "\u3010\u753B\u9762\u4EA4\u53C9\u53C2\u8003\u3011\n" + references.join("\n\n") },
          { role: "user", content: instruction }
        ];
        const raw = await llm.chat(messages, { temperature: 0.7 }, { signal: AbortSignal.timeout(45e3) });
        const prompt2 = typeof raw === "string" ? raw.trim().replace(/^\x60{3}(?:text)?\s*([\s\S]*?)\s*\x60{3}$/i, "$1") : "";
        prepared = { prompt: prompt2 };
      }
    } catch (error) {
      const message = "\u5199\u8BCD\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u90BB\u820D LLM \u540E\u91CD\u8BD5\u3002";
      throw Object.assign(new Error(message, { cause: error }), { code: "GAME_IMAGE_PROMPT", gameMessage: message });
    }
    const original = typeof prepared?.prompt === "string" ? prepared.prompt.trim() : "";
    if (original) trace?.({ prompt: original });
    const prompt = englishText(original).replace(/\s+/g, " ");
    if (!/[A-Za-z]/.test(prompt) || !isEnglish(prompt) || prompt.length > 12e3) {
      const message = "\u5199\u8BCD\u8FD4\u56DE\u7A7A\u767D\u3001\u975E\u82F1\u6587\u6216\u8FC7\u957F\u7684\u63D0\u793A\u8BCD\uFF0C\u8BF7\u91CD\u8BD5\u3002";
      throw Object.assign(new Error(message), { code: "GAME_IMAGE_PROMPT", gameMessage: message });
    }
    return {
      ...image,
      negativePrompt: image.negativePrompt ?? sceneNegativePrompt(job, cast[0]),
      ...native ? { loras: prepared.loras, artist: prepared.artist } : {},
      prompt,
      renderer: native ? "studio" : "standard"
    };
  }
  async function imageRequest(c, people, task, snapshot) {
    const profile = { keyFile: c.requestFile };
    const saved = await manifest(profile);
    if (saved.prompt) return saved;
    task.stage = "preparing";
    const camera = c.key.startsWith("camera-photo-");
    const job = c.job.kind === "property-photo" ? { ...c.job, camera, photoCoverage: readCoverage(c.job.photoCoverage) } : c.job;
    const request = await buildImageRequest(job, people, c.save.state.settings ?? c.save.state.photoSettings, task, await snapshotConfig(snapshot));
    if (currentArt(c)) await saveMeta(profile, request);
    return request;
  }
  async function buildImageRequest(job, people, settings, task, config) {
    if (job.kind === "victory") return writeImagePrompt(job, people, config, task, victoryImage);
    const portrait2 = job.kind === "portrait";
    const wide = job.kind === "confinement-photo" || job.kind === "service-photo";
    const { width, height } = wide ? { width: 1280, height: 720 } : job.width && job.height ? job : imageSize(settings, portrait2 ? "portrait" : "photo");
    if (job.kind === "service-photo") return writeImagePrompt(job, people, config, task, { width, height, negativePrompt: intimateNegative(job) });
    return writeImagePrompt(job, people, config, task, { width, height });
  }
  function sceneNegativePrompt(job, person) {
    const propertyPhoto = job.kind === "property-photo";
    const portrait2 = job.kind === "portrait";
    const outfit = propertyPhoto ? photoOutfit(job) : job.level;
    const customCoverage = propertyPhoto && job.photoCoverage?.[photoCoverageKey(job, maleSubject(job, person))];
    const negative = [imageNegative];
    if (job.kind !== "confinement-photo") negative.push("multiple people");
    if (outfit >= 5) negative.push(nudeNegative);
    if (portrait2 && job.level === 3) negative.push(upperGarments, coveredChest);
    if (portrait2 && [2, 3].includes(job.level)) negative.push("boxers, boxer briefs, boyshorts, shorts");
    if (portrait2 && job.level === 4) negative.push(upperGarments, coveredChest, lowerGarments, "censor bar");
    if (propertyPhoto && !customCoverage && outfit < 4) {
      negative.push("exposed groin, transparent underwear, boxers, boxer briefs, boyshorts");
    }
    if (propertyPhoto && outfit < 3 && !customCoverage) negative.push("bare breasts, uncovered chest");
    if (job.kind === "confinement-photo") negative.push("third-person camera, extra limbs, duplicate partner");
    if (job.kind === "solo-photo") negative.push("pov, foreground hand, disembodied hand, cropped hands, fisheye, extreme foreshortening");
    if (portrait2) negative.push(backgroundNegative);
    return job.kind === "mail-photo" ? [imageNegative, "multiple people, external camera, mosaic, censor bar", job.photoTier === "uncovered" ? nudeNegative : ""].filter(Boolean).join(", ") : negative.join(", ");
  }
  async function prepareTemporary(body, onProgress, task, active) {
    const actor = "lan";
    let person, job, settings;
    if (body.purpose === "bonus") {
      const record2 = recordSave(body.recordId);
      if (record2.state.winner !== "player" || !seats.slice(1).includes(body.seat)) fail("\u8FD9\u4E2A\u573A\u666F\u4E0D\u53EF\u7528", 409);
      person = record2.state.cast[seats.indexOf(body.seat) - 1];
      if (!person) fail("\u627E\u4E0D\u5230\u540C\u684C\u89D2\u8272", 404);
      const customPose = body.pose === "custom" ? normalizeCustomScenePose(body.customPose) : null;
      if (!customPose && !SCENE_POSE_KEYS.includes(body.pose)) fail("\u8BF7\u9009\u62E9\u6709\u6548\u7684\u573A\u666F\u52A8\u4F5C");
      job = {
        kind: "service-photo",
        actor,
        level: 5,
        look: "signature",
        pose: body.pose,
        customPose,
        climax: body.climax === true,
        sceneRenderVersion: SCENE_RENDER_VERSION
      };
    } else {
      if (!Number.isSafeInteger(body.characterId) || body.characterId < 1) fail("\u8BF7\u9009\u62E9\u90BB\u820D\u89D2\u8272");
      if (!Number.isInteger(body.level) || body.level < 0 || body.level > 5) fail("\u8863\u88C5\u6863\u4F4D\u65E0\u6548");
      const role = await bridgeTools.call("get_character_profile", { characterId: body.characterId });
      if (!role?.name && !role?.display_name) fail("\u627E\u4E0D\u5230\u90BB\u820D\u89D2\u8272", 404);
      person = { id: body.characterId, name: role.display_name ?? role.name, appearance: profileAppearance(role) };
      try {
        settings = normalizeImageSettings({ photoWidth: body.width, photoHeight: body.height });
      } catch {
        fail("\u7167\u7247\u5C3A\u5BF8\u65E0\u6548");
      }
      job = {
        kind: body.purpose === "aphrodisiac" ? "solo-photo" : "property-photo",
        actor,
        level: body.level,
        look: "signature",
        renderVersion: 1,
        propertyLevel: 2,
        camera: body.purpose === "camera"
      };
      if (job.kind === "property-photo") {
        const scene = typeof body.scenePrompt === "string" ? body.scenePrompt.trim() : "";
        if (!scene || scene.length > MATCH_LIMITS.propertyPromptMax) fail("\u8BF7\u586B\u5199\u6709\u6548\u7684\u5730\u4EA7\u62CD\u6444\u63D0\u793A\u8BCD");
        job.scenePrompt = scene;
        job.photoCoverage = readCoverage(body.photoCoverage);
      }
    }
    const request = await buildImageRequest(job, [person], settings, task, await snapshotConfig(task.studioSnapshot));
    if (!active()) return;
    const characterId = Number.isSafeInteger(person.id) && person.id > 0 ? person.id : void 0;
    return renderPreview({ ...request, characterId }, onProgress, active);
  }
  async function previewCharacter(id) {
    if (!Number.isSafeInteger(id) || id < 1) fail("\u8BF7\u9009\u62E9\u90BB\u820D\u89D2\u8272");
    const role = await bridgeTools.call("get_character_profile", { characterId: id });
    const name = role?.display_name || role?.name;
    if (!name) fail("\u627E\u4E0D\u5230\u90BB\u820D\u89D2\u8272", 404);
    return { id, name, appearance: profileAppearance(role) || role.short_prompt || role.base_prompt || "" };
  }
  function readCoverage(value) {
    if (value === void 0) return void 0;
    try {
      return normalizePhotoCoverage(value);
    } catch (error) {
      fail(error.message, 422);
    }
  }
  async function previewJob(body) {
    const { category, look = "signature" } = body;
    if (!Object.hasOwn(LOOKS, look)) fail("\u8BF7\u9009\u62E9\u6709\u6548\u7684\u9020\u578B");
    const job = { actor: "lan", look, level: body.level ?? 0 };
    if (!Number.isInteger(job.level) || job.level < 0 || job.level > (category === "portrait" ? 6 : 5)) fail("\u8863\u88C5\u6863\u4F4D\u65E0\u6548");
    if (category === "portrait") return { ...job, kind: "portrait", aftermath: body.aftermath === true };
    if (category === "mail") {
      if (!Object.hasOwn(PHOTO_TIERS, body.photoTier)) fail("\u8BF7\u9009\u62E9\u5199\u771F\u6863\u4F4D");
      return { ...job, kind: "mail-photo", photoTier: body.photoTier };
    }
    if (category === "service") {
      const { pose } = body, climax = body.climax === true;
      if (body.scene === "confinement") {
        if (!CONFINEMENT_POSES.includes(pose)) fail("\u8BF7\u9009\u62E9\u56DA\u7981\u573A\u666F\u52A8\u4F5C");
        return { ...job, kind: "confinement-photo", pose, climax, subjectIsCaptive: body.subjectIsCaptive !== false };
      }
      if (body.scene !== "ordinary" || pose !== "custom" && !SCENE_POSE_KEYS.includes(pose)) fail("\u8BF7\u9009\u62E9\u6709\u6548\u7684\u573A\u666F\u52A8\u4F5C");
      return { ...job, kind: "service-photo", pose, climax, sceneRenderVersion: SCENE_RENDER_VERSION };
    }
    if (category === "item") {
      if (!Object.hasOwn(PREVIEW_ITEMS, body.item)) fail("\u8BF7\u9009\u62E9\u652F\u6301\u751F\u56FE\u7684\u9053\u5177");
      if (body.item === "aphrodisiac") return { ...job, kind: "solo-photo", renderVersion: 1 };
    }
    const locations = previewLocations(normalizePropertyLibrary(await manifest({ keyFile: libraryFile })));
    const location = Object.hasOwn(locations, body.location) && locations[body.location];
    const propertyLevel2 = category === "property" ? body.propertyLevel : 2;
    if (!location || category === "property" && !location.property) fail("\u8BF7\u9009\u62E9\u6709\u6548\u7684\u62CD\u6444\u5730\u5757");
    if (propertyLevel2 !== 2 && propertyLevel2 !== 3) fail("\u8BF7\u9009\u62E9\u6709\u6548\u7684\u5730\u4EA7\u7B49\u7EA7");
    let scenePrompt = location.scenePrompt;
    if (body.scenePrompt !== void 0) {
      if (!location.property || typeof body.scenePrompt !== "string" || !body.scenePrompt.trim() || body.scenePrompt.length > MATCH_LIMITS.propertyPromptMax) fail("\u8BF7\u586B\u5199\u6709\u6548\u7684\u5730\u4EA7\u62CD\u6444\u63D0\u793A\u8BCD", 422);
      scenePrompt = body.scenePrompt.trim();
    }
    if (body.photoCoverage !== void 0 && !location.property) fail("\u6B64\u5730\u5757\u6CA1\u6709\u5730\u4EA7\u5361\u62CD\u6444\u8303\u56F4", 422);
    const photoCoverage = body.photoCoverage === void 0 ? location.photoCoverage : readCoverage(body.photoCoverage);
    return { ...job, kind: "property-photo", propertyLevel: propertyLevel2, scenePrompt, photoCoverage, renderVersion: 1, camera: category === "item" };
  }
  router.post("/studio-parameters", async (req, res) => {
    const body = req.body ?? {};
    if (!Object.hasOwn(PREVIEW_CATEGORIES, body.category)) fail("\u8BF7\u9009\u62E9\u751F\u56FE\u7C7B\u578B");
    if (body.category === "victory") return res.json({ fields: [] });
    const job = await previewJob(body);
    const person = await studioCharacter(await previewCharacter(body.characterId));
    res.json({
      fields: sceneParameterFields(job, person).filter((field) => field.key),
      ...job.photoCoverage ? { coverageKey: photoCoverageKey(job, maleSubject(job, person)) } : {}
    });
  });
  async function withDeveloperMedia(render2) {
    const sessionId = developerMediaSession;
    const previous = db.load(sessionId);
    if (previous && !previous.state.developerPreview) fail("\u5F00\u53D1\u8005\u5A92\u4F53\u69FD\u5DF2\u88AB\u5360\u7528", 409);
    const dir = path.join(gameDataDir, sessionId);
    const root = await fs.realpath(gameDataDir);
    async function clearFiles() {
      const realDir = await fs.realpath(dir).catch((error) => {
        if (error.code !== "ENOENT") throw error;
      });
      if (!realDir) return;
      if (realDir !== path.join(root, sessionId)) fail("\u5F00\u53D1\u8005\u5A92\u4F53\u76EE\u5F55\u65E0\u6548", 409);
      const entries = await fs.readdir(dir, { withFileTypes: true });
      await Promise.all(entries.filter((entry) => entry.isFile() && /^[\w-]+\.png$/.test(entry.name)).map((entry) => fs.rm(path.join(dir, entry.name), { force: true })));
    }
    const slot = db.write(sessionId, "\u5F00\u53D1\u8005\u751F\u56FE\u9884\u89C8", developerMediaState, previous?.revision ?? 0);
    const context2 = { dir, url: (name) => "/game-media/" + gameId + "/" + sessionId + "/" + name };
    try {
      await clearFiles();
      return await render2(sessionId, context2);
    } finally {
      if (db.load(sessionId)?.revision === slot.revision) {
        await clearFiles();
      }
    }
  }
  function rememberPreviewRequest(task, prepared, route) {
    const { prompt, negativePrompt, width, height, loras } = prepared.request;
    task.prepared = prepared;
    task.details = { ...task.details, prompt, negativePrompt, width, height, route, loraCount: loras?.length };
  }
  async function prepareDeveloper(body, task, onProgress, active) {
    let prepared = task.prepared;
    const category = prepared?.category ?? body.category;
    if (!Object.hasOwn(PREVIEW_CATEGORIES, category)) fail("\u8BF7\u9009\u62E9\u9884\u89C8\u7C7B\u578B");
    if (!prepared) {
      let job, people, settings;
      if (category === "victory") {
        const { characterIds } = body;
        if (!Array.isArray(characterIds) || characterIds.length !== 3 || new Set(characterIds).size !== 3) fail("\u8BF7\u9009\u62E9\u4E09\u4F4D\u4E0D\u540C\u7684\u90BB\u820D\u89D2\u8272");
        people = await Promise.all(characterIds.map(previewCharacter));
        job = { kind: "victory" };
      } else {
        people = [await previewCharacter(body.characterId)];
        job = await previewJob(body);
        if (job.kind === "service-photo" && job.pose === "custom") {
          job.customPose = await draftPose(body.description, "preview/" + task.id, SCENE_POSE_KEYS);
        }
        if (category !== "service") {
          const group = category === "portrait" ? "portrait" : "photo";
          try {
            settings = normalizeImageSettings({ [group + "Width"]: body.width, [group + "Height"]: body.height });
          } catch {
            fail("\u56FE\u7247\u5C3A\u5BF8\u65E0\u6548\uFF0C\u586B\u5199 256 \u81F3 2048 \u5185\u7684 8 \u7684\u500D\u6570", 422);
          }
        }
      }
      if (!active()) return;
      const request2 = await buildImageRequest(job, people, settings, task, await snapshotConfig(task.studioSnapshot));
      prepared = { category, request: { ...request2, characterId: people.length === 1 ? people[0].id : void 0 } };
    } else if (task.details?.studio) {
      task.details = { ...task.details, studio: { ...task.details.studio, reused: true } };
    }
    const { request } = prepared;
    rememberPreviewRequest(task, prepared, request.renderer === "studio" ? "\u56FE\u7247\u5B9E\u9A8C\u5BA4" : "llm:chat \xB7 image:generate");
    if (!active()) return;
    const result = await renderPreview(request, onProgress, active, category === "victory");
    if (result?.request?.workflow && !request.workflow) task.prepared = { category, request: result.request };
    return result;
  }
  async function renderPreview(request, onProgress, active, group = false) {
    if (request.renderer === "studio" && hasStudio() || typeof imageService.renderTemporary === "function") {
      const result = await submitImage(request, { onProgress, temporary: true, group });
      return active() ? previewResult(result.bytes, request, result) : void 0;
    }
    return withDeveloperMedia(async (sessionId, context2) => {
      if (!active()) return;
      const result = await submitImage(request, { sessionId, onProgress, group });
      if (!active()) return;
      return previewResult(await fs.readFile(path.join(context2.dir, assetName(context2, result.url))), request, result);
    });
  }
  function previewResult(bytes, request, result) {
    if (blankImage(bytes)) fail("\u751F\u6210\u7ED3\u679C\u4E3A\u7A7A\u767D\uFF0C\u8BF7\u91CD\u65B0\u751F\u6210", 422);
    return { bytes, request: { ...request, workflow: request.workflow ?? result.workflow, sourceMode: result.sourceMode, loras: result.loras ?? request.loras } };
  }
  async function refinementSource(source) {
    if (!source || !["victory", "match"].includes(source.kind)) fail("\u8BF7\u9009\u62E9\u5DF2\u751F\u6210\u7684\u56FE\u7247");
    const save = source.kind === "victory" ? recordSave(source.sessionId) : savedMatch(source);
    const { state } = save;
    let c, url;
    if (source.kind === "victory") {
      const job = victoryContext(save);
      const meta = await manifest(job);
      if (state.victory?.status === "queued" && !meta.preview) fail("\u80DC\u5229\u56FE\u6B63\u5728\u751F\u6210", 409);
      url = await savedVictoryURL(save);
      if (!url) fail("\u80DC\u5229\u56FE\u5C1A\u672A\u5C31\u7EEA", 409);
      c = victoryContext(save);
    } else {
      const job = validId(source.key) && state.art?.[source.key];
      if (!job?.url || job.status === "queued") fail("\u56FE\u7247\u5C1A\u672A\u5C31\u7EEA", 409);
      const photo = photoWithPrivateOriginal(state, source.key, job.kind);
      if ((job.kind === "mail-photo" || photo) && (!photo?.unlocked || photo.rejected)) {
        fail("\u8BF7\u5148\u89E3\u9501\u7167\u7247", 403);
      }
      url = job.url;
      c = context(save, source.key, job);
    }
    if (url !== source.url) fail("\u56FE\u7247\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00", 409);
    const filename = assetName(c, url);
    const request = await manifest({ keyFile: c.requestFile });
    if (!request.prompt) fail("\u539F\u56FE\u672A\u4FDD\u5B58\u751F\u56FE\u53C2\u6570", 409);
    const metadata = await manifest(c);
    return { save, c, filename, request: {
      ...request,
      sourceMode: metadata.sourceMode ?? request.sourceMode,
      characterId: c.job.actor && state.guests?.[c.job.actor]?.id || void 0
    } };
  }
  async function refineTemporary(source, get, onProgress) {
    if (!imageService.refineGameImage) fail("\u5F53\u524D\u90BB\u820D\u7248\u672C\u4E0D\u652F\u6301\u653E\u5927\u7EC6\u5316", 409);
    if (source?.kind === "temporary") {
      const original = get(source.id);
      if (!original.bytes || !original.request) fail("\u5C1A\u672A\u751F\u6210\u539F\u56FE", 409);
      const result2 = await imageService.refineGameImage({ bytes: original.bytes, request: original.request, onProgress });
      return { bytes: result2.bytes, request: original.request, target: source };
    }
    const { save, filename, request } = await refinementSource(source);
    const result = await imageService.refineGameImage({ sessionId: save.sessionId, filename, request, onProgress });
    return { bytes: result.bytes, request, target: source };
  }
  async function adoptRefined(task) {
    const { target } = task;
    const { save, c } = await refinementSource(target);
    const filename = "refined-" + randomUUID() + ".png";
    const file = path.join(c.dir, filename), url = c.url(filename);
    await fs.writeFile(file, task.bytes, { flag: "wx" });
    let saved;
    try {
      const next = structuredClone(save.state);
      if (target.kind === "victory") next.victory = { ...next.victory, status: "ready", url };
      else next.art[target.key] = { ...next.art[target.key], status: "ready", url };
      saved = db.write(save.sessionId, save.title, next, save.revision);
    } catch (error) {
      await fs.rm(file, { force: true }).catch(() => {
      });
      throw error;
    }
    if (target.kind === "victory") {
      const previous = assetName(c, target.url);
      await fs.rm(path.join(c.dir, previous), { force: true }).catch(() => {
      });
      return { url, record: await publicRecord(saved) };
    }
    return { url, saved };
  }
  registerMediaTasks({
    router,
    gameId,
    enqueueImage,
    reportProgress,
    prepare: prepareTemporary,
    prepareDeveloper,
    studioSnapshot,
    refine: refineTemporary,
    adopt: adoptRefined,
    stillExists: (id) => validId(id) && db.load(id)?.state.kind === "match-result",
    fail
  });
  async function render(c, task, snapshot) {
    const { sessionId, job, dir, privateDir } = c;
    await fs.mkdir(privateDir, { recursive: true });
    if (job.kind === "victory") {
      await renderVictory(c, task, snapshot);
      return;
    }
    const m = await manifest(c);
    if (m.preview && await exists(path.join(dir, m.preview))) return;
    const privateOriginal = !!photoWithPrivateOriginal(c.save.state, c.key, job.kind);
    const person = c.save.state.kind === "match-result" ? c.save.state.cast[seats.indexOf(job.actor) - 1] : c.save.state.guests[job.actor];
    if (!m.source || !await exists(privateOriginal ? c.original : path.join(dir, m.source))) {
      const request = await imageRequest(c, [person], task, snapshot);
      if (!currentArt(c)) return;
      const characterId = Number.isSafeInteger(person?.id) && person.id > 0 ? person.id : void 0;
      const temporary = privateOriginal && (request.renderer === "studio" && hasStudio() || typeof imageService.renderTemporary === "function");
      const result = await submitImage({ ...request, characterId }, { sessionId, temporary, onProgress: (event) => reportProgress(task, event) });
      if (temporary) {
        if (!currentArt(c)) return;
        task.stage = "saving";
        await fs.writeFile(c.original, result.bytes);
        m.source = "photo-" + randomUUID() + ".png";
        m.sourceMode = result.sourceMode;
      } else {
        task.stage = "saving";
        m.source = assetName(c, result.url);
        m.sourceMode = result.sourceMode;
        if (!currentArt(c)) {
          await fs.rm(path.join(dir, m.source), { force: true });
          return;
        }
        if (privateOriginal) await fs.rename(path.join(dir, m.source), c.original);
      }
      if (result.workflow && !request.workflow) await saveMeta({ keyFile: c.requestFile }, { ...request, workflow: result.workflow });
      await saveMeta(c, m);
    }
    const file = privateOriginal ? c.original : path.join(dir, m.source);
    if (await blankPortrait(file)) {
      await fs.rm(file, { force: true });
      throw Object.assign(new Error(blankPortraitMessage), { blank: true });
    }
    if (privateOriginal) {
      const preview = import_pngjs.default.PNG.sync.read(await fs.readFile(c.original));
      mosaicPhoto(preview);
      m.preview = "preview-" + randomUUID() + ".png";
      await fs.writeFile(path.join(dir, m.preview), import_pngjs.default.PNG.sync.write(preview));
    } else m.preview = m.source;
    m.portraitValidated = true;
    delete m.failedAttempt;
    delete m.failedBlank;
    delete m.failedLoraWorkflow;
    delete m.failedPrompt;
    await saveMeta(c, m);
  }
  function reportProgress(task, { phase, stage, step, totalSteps, max, estimated }) {
    if (phase === "submitted" || phase === "waiting") task.stage = "waiting";
    else if (phase === "done" || phase === "executed") task.stage = "saving";
    else if (phase === "started" || phase === "executing" || stage === "submitting") task.stage = "working";
    if (phase !== "sampling" || estimated) return;
    const total = totalSteps ?? max;
    if (Number.isFinite(step) && Number.isFinite(total) && total > 0) {
      task.stage = "sampling";
      task.step = Math.min(total, Math.max(0, step));
      task.total = total;
    }
  }
  function submitImage(request, { sessionId, matchId, temporary = false, group = false, onProgress }) {
    const options = {
      sessionId,
      onProgress,
      prompt: request.prompt,
      width: request.width,
      height: request.height,
      negativePrompt: request.negativePrompt,
      characterId: request.characterId
    };
    if (request.renderer === "studio" && hasStudio()) {
      return imageService.renderStudioImage({ ...options, group, artist: request.artist, loras: request.loras, workflow: request.workflow }, temporary);
    }
    if (group && request.renderer === void 0 && typeof imageService.renderVictory === "function") {
      return imageService.renderVictory({ sessionId, matchId, request, onProgress });
    }
    return temporary ? imageService.renderTemporary(options) : imageService.generate(options);
  }
  async function renderVictory(c, task, snapshot) {
    const { sessionId } = c;
    const matchId = c.save.state.matchId;
    const profile = { keyFile: c.requestFile };
    const request = await imageRequest(c, c.save.state.cast, task, snapshot);
    if (!currentArt(c)) return;
    const result = await submitImage({ ...victoryImage, ...request }, { sessionId, matchId, group: true, onProgress: (event) => reportProgress(task, event) });
    const source = assetName(c, result.url);
    const target = path.join(c.dir, source);
    if (!currentArt(c)) {
      await fs.rm(target, { force: true });
      return;
    }
    if (await blankPortrait(target)) {
      await fs.rm(target, { force: true });
      throw Object.assign(new Error("\u80DC\u5229\u56FE\u4E3A\u7A7A\u767D"), { blank: true });
    }
    try {
      if (result.workflow && !request.workflow) await saveMeta(profile, { ...request, workflow: result.workflow });
      await saveMeta(c, { source, preview: source, sourceMode: result.sourceMode });
      if (!currentArt(c)) {
        await fs.rm(target, { force: true });
        return;
      }
    } catch (error) {
      await fs.rm(target, { force: true });
      throw error;
    }
    const previous = c.job.url?.split("/").pop();
    if (previous && previous !== source && /^[\w-]+\.png$/.test(previous) && c.url(previous) === c.job.url) {
      await fs.rm(path.join(c.dir, previous), { force: true });
    }
  }
  async function artStatus(c, priority = 5) {
    const attempt = c.job.attempt ?? 0;
    let active = running.get(c.id);
    if (!active) {
      const m = await manifest(c);
      if (m.preview && await exists(path.join(c.dir, m.preview))) {
        if (c.job.kind === "portrait" && !m.portraitValidated && await blankPortrait(path.join(c.dir, m.preview)).catch(() => false)) {
          return { status: "error", error: blankPortraitMessage, blank: true, attempt };
        }
        const state = db.load(c.sessionId)?.state;
        const photo = photoWithPrivateOriginal(state, c.key, c.job.kind);
        const hasPrivateOriginal = !!photoWithPrivateOriginal(c.save.state, c.key, c.job.kind);
        if (photo && state.matchId === c.save.state.matchId && !photo.rejected && (state.kind === "match-result" || photo.unlocked)) {
          const published = path.join(c.dir, m.source);
          if (!await exists(published)) {
            const pending = path.join(c.privateDir, randomUUID() + ".tmp");
            try {
              await fs.copyFile(c.original, pending);
              await fs.rename(pending, published);
            } catch (error) {
              if (!await exists(published)) {
                if (error.code === "ENOENT") return { status: "error", error: "\u7167\u7247\u539F\u56FE\u5DF2\u9057\u5931", attempt };
                throw error;
              }
            } finally {
              await fs.rm(pending, { force: true });
            }
          }
          return { status: "ready", url: c.url(m.source), attempt };
        }
        return { status: "ready", url: c.url(m.preview), attempt, ...hasPrivateOriginal ? { masked: true } : {} };
      }
      if (m.failedAttempt === attempt) {
        if (m.failedBlank) return { status: "error", error: c.job.kind === "portrait" ? blankPortraitMessage : "\u751F\u6210\u7ED3\u679C\u662F\u4E00\u7247\u7A7A\u767D\uFF0C\u8BF7\u91CD\u8BD5\u3002", blank: true, attempt };
        const message = m.failedLoraWorkflow ? "\u5DE5\u4F5C\u6D41\u7F3A\u5C11\u89D2\u8272 LoRA \u63A5\u5165\u53E3\uFF0C\u8BF7\u5728\u90BB\u820D\u5207\u6362\u5DE5\u4F5C\u6D41\u540E\u91CD\u8BD5\u3002" : "\u90BB\u820D\u672A\u80FD\u751F\u6210\u56FE\u7247";
        return { status: "error", error: m.failedPrompt ?? m.failedAppearance ?? message, attempt };
      }
      active = running.get(c.id);
    }
    if (active) return { ...active, attempt, slow: active.startedAt != null && Date.now() - active.startedAt > 9e4 };
    if (!currentArt(c)) return { status: "queued", attempt };
    const task = { status: "queued", attempt };
    const snapshot = studioSnapshot();
    running.set(c.id, task);
    enqueueImage(task, priority, async () => {
      try {
        if (!currentArt(c)) return;
        task.status = "generating";
        await render(c, task, snapshot);
      } catch (error) {
        if (currentArt(c)) {
          console.warn("[midnight-street] image generation failed:", error.name);
          await fs.mkdir(c.privateDir, { recursive: true });
          await saveMeta(c, {
            ...await manifest(c),
            failedAttempt: attempt,
            failedBlank: !!error.blank,
            failedLoraWorkflow: error.code === "GAME_LORA_WORKFLOW",
            failedPrompt: error.code === "GAME_IMAGE_PROMPT" ? error.gameMessage : void 0
          });
        }
      } finally {
        running.delete(c.id);
      }
    });
    return task;
  }
  router.post("/art", async (req, res) => {
    const save = savedMatch(req.body || {});
    const jobs = Object.entries(save.state.art || {}).filter(([key, job]) => {
      if (job.status !== "queued" || !validId(key) || !seats.slice(1).includes(job.actor) || !Object.hasOwn(looks, job.look) || !Number.isInteger(job.level) || !Object.hasOwn(wardrobe, job.level)) return false;
      if (job.kind === "portrait") return job.aftermath === void 0 || job.aftermath === true && save.state.players[job.actor]?.aftermathUntil > save.state.round;
      if (job.level > 5) return false;
      if (job.kind === "property-photo") return [2, 3].includes(job.propertyLevel) && save.state.propertyPhotos?.some((photo) => photo.id === key && photo.actor === job.actor && photo.level === job.level && photo.propertyLevel === job.propertyLevel && photo.scenePrompt === job.scenePrompt && !photo.rejected) && (job.scenePrompt === void 0 || typeof job.scenePrompt === "string" && job.scenePrompt.length <= 600);
      if (job.kind === "solo-photo") return save.state.soloPhotos?.some((photo) => photo.id === key && photo.actor === job.actor && photo.level === job.level);
      if (job.kind === "mail-photo") return Object.hasOwn(PHOTO_TIERS, job.photoTier) && save.state.mail?.some((photo) => photo.id === key && photo.actor === job.actor && photo.photoTier === job.photoTier && !photo.rejected);
      if (job.kind === "service-photo") return job.service === "intimate" && (SCENE_POSE_KEYS.includes(job.pose) || normalizeCustomScenePose(job.customPose)) && save.state.privateScenes?.some((photo) => photo.id === key && photo.actor === job.actor && photo.service === job.service);
      return job.kind === "confinement-photo" && CONFINEMENT_POSES.includes(job.pose) && (save.state.phase?.kind === "confinement-scene" && save.state.phase.imageKey === key && save.state.phase.pose === job.pose || save.state.privateScenes?.some((photo) => photo.id === key && photo.actor === job.actor && photo.service === "confinement"));
    });
    const priority = req.body?.priority;
    if (priority) jobs.sort(([a], [b]) => Number(b === priority) - Number(a === priority));
    const results = {};
    const audit = Array.isArray(req.body?.audit) ? req.body.audit.slice(0, seats.length - 1) : [];
    for (const key of audit) {
      const job = validId(key) && save.state.art?.[key];
      if (job?.kind !== "portrait" || job.status !== "ready" || !seats.slice(1).includes(job.actor)) continue;
      const c = context(save, key, job);
      const filename = typeof job.url === "string" ? job.url.split("/").pop() : "";
      if (!/^[\w-]+\.png$/.test(filename) || job.url !== c.url(filename)) continue;
      if (await blankPortrait(path.join(c.dir, filename)).catch(() => false)) {
        results[key] = { status: "error", error: blankPortraitMessage, blank: true, url: job.url, attempt: job.attempt ?? 0 };
      }
    }
    for (const [key, job] of jobs) {
      const order = key === save.state.phase?.imageKey ? 0 : job.kind === "mail-photo" ? 20 : key === priority ? 1 : 6;
      results[key] = await artStatus(context(save, key, job), order);
    }
    res.json(results);
  });
}
export {
  register as default
};
// pngjs original work Copyright (c) 2015 Luke Page & Original Contributors
// pngjs derived work Copyright (c) 2012 Kuba Niegowski
// 
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
// 
// The above copyright notice and this permission notice shall be included in
// all copies or substantial portions of the Software.
// 
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
// THE SOFTWARE.
// 
