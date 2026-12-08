/**
 * Cinematic Motion Engine v4.0 — Deterministic Whisper Word & Syllable Viseme Array
 * Author: Roedy Rustam
 * Source: aligned-words.json (45 words)
 */
(function (global) {
  const WHISPER_WORDS = [
  {
    "word": "Dari",
    "start": 0.114,
    "end": 0.346,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "Da",
        "viseme": "A",
        "start": 0.114,
        "end": 0.23
      },
      {
        "syllable": "ri",
        "viseme": "I",
        "start": 0.23,
        "end": 0.346
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "ujung",
    "start": 0.346,
    "end": 0.617,
    "phoneme": "U",
    "syllables": [
      {
        "syllable": "u",
        "viseme": "U",
        "start": 0.346,
        "end": 0.436
      },
      {
        "syllable": "jun",
        "viseme": "U",
        "start": 0.436,
        "end": 0.527
      },
      {
        "syllable": "g",
        "viseme": "REST",
        "start": 0.527,
        "end": 0.617
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "selatan",
    "start": 0.617,
    "end": 0.952,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "se",
        "viseme": "E",
        "start": 0.617,
        "end": 0.729
      },
      {
        "syllable": "la",
        "viseme": "A",
        "start": 0.729,
        "end": 0.84
      },
      {
        "syllable": "tan",
        "viseme": "A",
        "start": 0.84,
        "end": 0.952
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "Sulawesi",
    "start": 0.952,
    "end": 1.738,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "Su",
        "viseme": "U",
        "start": 0.952,
        "end": 1.148
      },
      {
        "syllable": "la",
        "viseme": "A",
        "start": 1.148,
        "end": 1.345
      },
      {
        "syllable": "we",
        "viseme": "WQ",
        "start": 1.345,
        "end": 1.542
      },
      {
        "syllable": "si",
        "viseme": "I",
        "start": 1.542,
        "end": 1.738
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "lahir",
    "start": 2.047,
    "end": 2.382,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "la",
        "viseme": "A",
        "start": 2.047,
        "end": 2.215
      },
      {
        "syllable": "hir",
        "viseme": "I",
        "start": 2.215,
        "end": 2.382
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "warisan",
    "start": 2.382,
    "end": 2.73,
    "phoneme": "WQ",
    "syllables": [
      {
        "syllable": "wa",
        "viseme": "WQ",
        "start": 2.382,
        "end": 2.498
      },
      {
        "syllable": "ri",
        "viseme": "I",
        "start": 2.498,
        "end": 2.614
      },
      {
        "syllable": "san",
        "viseme": "A",
        "start": 2.614,
        "end": 2.73
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "maritim",
    "start": 2.73,
    "end": 3.117,
    "phoneme": "MBP",
    "syllables": [
      {
        "syllable": "ma",
        "viseme": "MBP",
        "start": 2.73,
        "end": 2.859
      },
      {
        "syllable": "ri",
        "viseme": "I",
        "start": 2.859,
        "end": 2.988
      },
      {
        "syllable": "tim",
        "viseme": "I",
        "start": 2.988,
        "end": 3.117
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "yang",
    "start": 3.117,
    "end": 3.246,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "yan",
        "viseme": "A",
        "start": 3.117,
        "end": 3.181
      },
      {
        "syllable": "g",
        "viseme": "REST",
        "start": 3.181,
        "end": 3.246
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "menaklukkan",
    "start": 3.246,
    "end": 3.761,
    "phoneme": "MBP",
    "syllables": [
      {
        "syllable": "me",
        "viseme": "MBP",
        "start": 3.246,
        "end": 3.375
      },
      {
        "syllable": "nak",
        "viseme": "A",
        "start": 3.375,
        "end": 3.503
      },
      {
        "syllable": "luk",
        "viseme": "U",
        "start": 3.503,
        "end": 3.632
      },
      {
        "syllable": "kan",
        "viseme": "A",
        "start": 3.632,
        "end": 3.761
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "samudra",
    "start": 3.761,
    "end": 4.444,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "sa",
        "viseme": "A",
        "start": 3.761,
        "end": 3.989
      },
      {
        "syllable": "mud",
        "viseme": "MBP",
        "start": 3.989,
        "end": 4.216
      },
      {
        "syllable": "ra",
        "viseme": "A",
        "start": 4.216,
        "end": 4.444
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "Kapal",
    "start": 5.792,
    "end": 6.076,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "Ka",
        "viseme": "A",
        "start": 5.792,
        "end": 5.934
      },
      {
        "syllable": "pal",
        "viseme": "MBP",
        "start": 5.934,
        "end": 6.076
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "Pinisi",
    "start": 6.076,
    "end": 6.72,
    "phoneme": "MBP",
    "syllables": [
      {
        "syllable": "Pi",
        "viseme": "MBP",
        "start": 6.076,
        "end": 6.291
      },
      {
        "syllable": "ni",
        "viseme": "I",
        "start": 6.291,
        "end": 6.505
      },
      {
        "syllable": "si",
        "viseme": "I",
        "start": 6.505,
        "end": 6.72
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "mahakarya",
    "start": 7.03,
    "end": 7.558,
    "phoneme": "MBP",
    "syllables": [
      {
        "syllable": "ma",
        "viseme": "MBP",
        "start": 7.03,
        "end": 7.162
      },
      {
        "syllable": "ha",
        "viseme": "A",
        "start": 7.162,
        "end": 7.294
      },
      {
        "syllable": "ka",
        "viseme": "A",
        "start": 7.294,
        "end": 7.426
      },
      {
        "syllable": "rya",
        "viseme": "A",
        "start": 7.426,
        "end": 7.558
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "pelaut",
    "start": 7.558,
    "end": 7.841,
    "phoneme": "MBP",
    "syllables": [
      {
        "syllable": "pe",
        "viseme": "MBP",
        "start": 7.558,
        "end": 7.7
      },
      {
        "syllable": "laut",
        "viseme": "A",
        "start": 7.7,
        "end": 7.841
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "Bugis",
    "start": 7.841,
    "end": 8.151,
    "phoneme": "MBP",
    "syllables": [
      {
        "syllable": "Bu",
        "viseme": "MBP",
        "start": 7.841,
        "end": 7.996
      },
      {
        "syllable": "gis",
        "viseme": "I",
        "start": 7.996,
        "end": 8.151
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "Makassar",
    "start": 8.151,
    "end": 8.615,
    "phoneme": "MBP",
    "syllables": [
      {
        "syllable": "Ma",
        "viseme": "MBP",
        "start": 8.151,
        "end": 8.306
      },
      {
        "syllable": "kas",
        "viseme": "A",
        "start": 8.306,
        "end": 8.46
      },
      {
        "syllable": "sar",
        "viseme": "A",
        "start": 8.46,
        "end": 8.615
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "yang",
    "start": 8.615,
    "end": 8.795,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "yan",
        "viseme": "A",
        "start": 8.615,
        "end": 8.705
      },
      {
        "syllable": "g",
        "viseme": "REST",
        "start": 8.705,
        "end": 8.795
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "diakui",
    "start": 8.795,
    "end": 9.156,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "dia",
        "viseme": "A",
        "start": 8.795,
        "end": 8.976
      },
      {
        "syllable": "kui",
        "viseme": "I",
        "start": 8.976,
        "end": 9.156
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "dunia",
    "start": 9.156,
    "end": 9.723,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "du",
        "viseme": "U",
        "start": 9.156,
        "end": 9.44
      },
      {
        "syllable": "nia",
        "viseme": "A",
        "start": 9.44,
        "end": 9.723
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "Di",
    "start": 11.049,
    "end": 11.216,
    "phoneme": "I",
    "syllables": [
      {
        "syllable": "Di",
        "viseme": "I",
        "start": 11.049,
        "end": 11.216
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "daratannya",
    "start": 11.216,
    "end": 11.989,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "da",
        "viseme": "A",
        "start": 11.216,
        "end": 11.409
      },
      {
        "syllable": "ra",
        "viseme": "A",
        "start": 11.409,
        "end": 11.602
      },
      {
        "syllable": "tan",
        "viseme": "A",
        "start": 11.602,
        "end": 11.796
      },
      {
        "syllable": "nya",
        "viseme": "A",
        "start": 11.796,
        "end": 11.989
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "berdiri",
    "start": 12.286,
    "end": 12.698,
    "phoneme": "MBP",
    "syllables": [
      {
        "syllable": "ber",
        "viseme": "MBP",
        "start": 12.286,
        "end": 12.423
      },
      {
        "syllable": "di",
        "viseme": "I",
        "start": 12.423,
        "end": 12.561
      },
      {
        "syllable": "ri",
        "viseme": "I",
        "start": 12.561,
        "end": 12.698
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "megah",
    "start": 12.698,
    "end": 12.956,
    "phoneme": "MBP",
    "syllables": [
      {
        "syllable": "me",
        "viseme": "MBP",
        "start": 12.698,
        "end": 12.827
      },
      {
        "syllable": "gah",
        "viseme": "A",
        "start": 12.827,
        "end": 12.956
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "Rumah",
    "start": 12.956,
    "end": 13.188,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "Ru",
        "viseme": "U",
        "start": 12.956,
        "end": 13.072
      },
      {
        "syllable": "mah",
        "viseme": "MBP",
        "start": 13.072,
        "end": 13.188
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "Adat",
    "start": 13.188,
    "end": 13.42,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "A",
        "viseme": "A",
        "start": 13.188,
        "end": 13.304
      },
      {
        "syllable": "dat",
        "viseme": "A",
        "start": 13.304,
        "end": 13.42
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "Tongkonan",
    "start": 13.42,
    "end": 13.897,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "Ton",
        "viseme": "O",
        "start": 13.42,
        "end": 13.579
      },
      {
        "syllable": "gko",
        "viseme": "O",
        "start": 13.579,
        "end": 13.738
      },
      {
        "syllable": "nan",
        "viseme": "A",
        "start": 13.738,
        "end": 13.897
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "dengan",
    "start": 13.897,
    "end": 14.129,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "den",
        "viseme": "E",
        "start": 13.897,
        "end": 14.013
      },
      {
        "syllable": "gan",
        "viseme": "A",
        "start": 14.013,
        "end": 14.129
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "atap",
    "start": 14.129,
    "end": 14.399,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "a",
        "viseme": "A",
        "start": 14.129,
        "end": 14.264
      },
      {
        "syllable": "tap",
        "viseme": "A",
        "start": 14.264,
        "end": 14.399
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "melengkung",
    "start": 14.399,
    "end": 14.786,
    "phoneme": "MBP",
    "syllables": [
      {
        "syllable": "me",
        "viseme": "MBP",
        "start": 14.399,
        "end": 14.496
      },
      {
        "syllable": "len",
        "viseme": "E",
        "start": 14.496,
        "end": 14.592
      },
      {
        "syllable": "gkun",
        "viseme": "U",
        "start": 14.592,
        "end": 14.689
      },
      {
        "syllable": "g",
        "viseme": "REST",
        "start": 14.689,
        "end": 14.786
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "bak",
    "start": 14.786,
    "end": 14.94,
    "phoneme": "MBP",
    "syllables": [
      {
        "syllable": "bak",
        "viseme": "MBP",
        "start": 14.786,
        "end": 14.94
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "perahu",
    "start": 14.941,
    "end": 15.495,
    "phoneme": "MBP",
    "syllables": [
      {
        "syllable": "pe",
        "viseme": "MBP",
        "start": 14.941,
        "end": 15.126
      },
      {
        "syllable": "ra",
        "viseme": "A",
        "start": 15.126,
        "end": 15.31
      },
      {
        "syllable": "hu",
        "viseme": "U",
        "start": 15.31,
        "end": 15.495
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "Semua",
    "start": 16.836,
    "end": 17.159,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "Se",
        "viseme": "E",
        "start": 16.836,
        "end": 16.997
      },
      {
        "syllable": "mua",
        "viseme": "MBP",
        "start": 16.997,
        "end": 17.159
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "disatukan",
    "start": 17.159,
    "end": 17.674,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "di",
        "viseme": "I",
        "start": 17.159,
        "end": 17.288
      },
      {
        "syllable": "sa",
        "viseme": "A",
        "start": 17.288,
        "end": 17.416
      },
      {
        "syllable": "tu",
        "viseme": "U",
        "start": 17.416,
        "end": 17.545
      },
      {
        "syllable": "kan",
        "viseme": "A",
        "start": 17.545,
        "end": 17.674
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "oleh",
    "start": 17.674,
    "end": 17.854,
    "phoneme": "O",
    "syllables": [
      {
        "syllable": "o",
        "viseme": "O",
        "start": 17.674,
        "end": 17.764
      },
      {
        "syllable": "leh",
        "viseme": "E",
        "start": 17.764,
        "end": 17.854
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "falsafah",
    "start": 17.854,
    "end": 18.318,
    "phoneme": "FV",
    "syllables": [
      {
        "syllable": "fal",
        "viseme": "FV",
        "start": 17.854,
        "end": 18.009
      },
      {
        "syllable": "sa",
        "viseme": "A",
        "start": 18.009,
        "end": 18.163
      },
      {
        "syllable": "fah",
        "viseme": "FV",
        "start": 18.163,
        "end": 18.318
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "luhur",
    "start": 18.318,
    "end": 18.86,
    "phoneme": "U",
    "syllables": [
      {
        "syllable": "lu",
        "viseme": "U",
        "start": 18.318,
        "end": 18.589
      },
      {
        "syllable": "hur",
        "viseme": "U",
        "start": 18.589,
        "end": 18.86
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "Siri",
    "start": 19.104,
    "end": 19.414,
    "phoneme": "I",
    "syllables": [
      {
        "syllable": "Si",
        "viseme": "I",
        "start": 19.104,
        "end": 19.259
      },
      {
        "syllable": "ri",
        "viseme": "I",
        "start": 19.259,
        "end": 19.414
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "na",
    "start": 19.414,
    "end": 19.543,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "na",
        "viseme": "A",
        "start": 19.414,
        "end": 19.543
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "Pacce",
    "start": 19.543,
    "end": 20.135,
    "phoneme": "MBP",
    "syllables": [
      {
        "syllable": "Pac",
        "viseme": "MBP",
        "start": 19.543,
        "end": 19.839
      },
      {
        "syllable": "ce",
        "viseme": "E",
        "start": 19.839,
        "end": 20.135
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "menjaga",
    "start": 20.393,
    "end": 20.831,
    "phoneme": "MBP",
    "syllables": [
      {
        "syllable": "men",
        "viseme": "MBP",
        "start": 20.393,
        "end": 20.539
      },
      {
        "syllable": "ja",
        "viseme": "A",
        "start": 20.539,
        "end": 20.685
      },
      {
        "syllable": "ga",
        "viseme": "A",
        "start": 20.685,
        "end": 20.831
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "kehormatan",
    "start": 20.831,
    "end": 21.592,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "ke",
        "viseme": "E",
        "start": 20.831,
        "end": 21.021
      },
      {
        "syllable": "hor",
        "viseme": "O",
        "start": 21.021,
        "end": 21.212
      },
      {
        "syllable": "ma",
        "viseme": "MBP",
        "start": 21.212,
        "end": 21.402
      },
      {
        "syllable": "tan",
        "viseme": "A",
        "start": 21.402,
        "end": 21.592
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "dan",
    "start": 21.875,
    "end": 22.081,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "dan",
        "viseme": "A",
        "start": 21.875,
        "end": 22.081
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "saling",
    "start": 22.081,
    "end": 22.365,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "sa",
        "viseme": "A",
        "start": 22.081,
        "end": 22.176
      },
      {
        "syllable": "lin",
        "viseme": "I",
        "start": 22.176,
        "end": 22.27
      },
      {
        "syllable": "g",
        "viseme": "REST",
        "start": 22.27,
        "end": 22.365
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "peduli",
    "start": 22.365,
    "end": 22.674,
    "phoneme": "MBP",
    "syllables": [
      {
        "syllable": "pe",
        "viseme": "MBP",
        "start": 22.365,
        "end": 22.468
      },
      {
        "syllable": "du",
        "viseme": "U",
        "start": 22.468,
        "end": 22.571
      },
      {
        "syllable": "li",
        "viseme": "I",
        "start": 22.571,
        "end": 22.674
      }
    ],
    "speaker": "NARATOR"
  },
  {
    "word": "sesama",
    "start": 22.674,
    "end": 23.305,
    "phoneme": "A",
    "syllables": [
      {
        "syllable": "se",
        "viseme": "E",
        "start": 22.674,
        "end": 22.884
      },
      {
        "syllable": "sa",
        "viseme": "A",
        "start": 22.884,
        "end": 23.095
      },
      {
        "syllable": "ma",
        "viseme": "MBP",
        "start": 23.095,
        "end": 23.305
      }
    ],
    "speaker": "NARATOR"
  }
];
  global.WHISPER_WORDS = WHISPER_WORDS;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { WHISPER_WORDS };
  }
})(typeof window !== 'undefined' ? window : globalThis);
