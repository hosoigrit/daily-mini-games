// Presentation metadata transcribed from the fixed visual/audio oracle.
export const events = {
  "EVT-01": {
    "backgroundId": "LAB_CAPSULE",
    "visibleCharacters": [
      "LUMI",
      "NAVI"
    ]
  },
  "EVT-02": {
    "backgroundId": "LAB_EXIT",
    "visibleCharacters": [
      "LUMI",
      "NAVI"
    ]
  },
  "EVT-03": {
    "backgroundId": "TUTORIAL",
    "visibleCharacters": [
      "LUMI",
      "NAVI"
    ]
  },
  "EVT-04": {
    "backgroundId": "LAB_LOG",
    "visibleCharacters": [
      "LUMI",
      "NAVI"
    ]
  },
  "EVT-05": {
    "backgroundId": "HAZARD_ALERT",
    "visibleCharacters": [
      "LUMI",
      "NAVI"
    ]
  },
  "EVT-06": {
    "backgroundId": "HAZARD_LOG",
    "visibleCharacters": [
      "LUMI",
      "NAVI"
    ]
  },
  "EVT-07": {
    "backgroundId": "LOCKED_GATE",
    "visibleCharacters": [
      "LUMI",
      "NAVI"
    ]
  },
  "EVT-08": {
    "backgroundId": "RESEARCH_LOG",
    "visibleCharacters": [
      "LUMI",
      "NAVI"
    ]
  },
  "EVT-09": {
    "backgroundId": "CORE_ALERT",
    "visibleCharacters": [
      "LUMI",
      "NAVI",
      "CORE"
    ]
  },
  "EVT-10": {
    "backgroundId": "CORE_STABLE",
    "visibleCharacters": [
      "LUMI",
      "NAVI",
      "CORE"
    ]
  },
  "EVT-11": {
    "backgroundId": "OUTSIDE",
    "visibleCharacters": [
      "LUMI",
      "NAVI"
    ]
  }
};

export const poses = {
  "EVT-01-L01": ["EXP-03", "AN-11"],
  "EVT-01-L02": ["EXP-04", "AN-08"],
  "EVT-01-L03": ["EXP-02", "AN-11"],
  "EVT-01-L04": ["EXP-04", "AN-08"],
  "EVT-02-L01": ["EXP-01", "AN-11"],
  "EVT-02-L02": ["EXP-04", "AN-11"],
  "EVT-02-L03": ["EXP-04", "AN-08"],
  "EVT-02-L04": ["EXP-02", "AN-11"],
  "EVT-02-L05": ["EXP-05", "AN-11"],
  "EVT-03-L01": ["EXP-01", "AN-11"],
  "EVT-03-L02": ["EXP-02", "AN-11"],
  "EVT-04-L01": ["EXP-03", "AN-11"],
  "EVT-04-L02": ["EXP-01", "AN-11"],
  "EVT-04-L03": ["EXP-04", "AN-08"],
  "EVT-04-L04": ["EXP-04", "AN-11"],
  "EVT-04-L05": ["EXP-05"],
  "EVT-05-L01": ["EXP-04", "AN-11", "AN-10"],
  "EVT-05-L02": ["EXP-05", "AN-11"],
  "EVT-05-L03": ["EXP-02"],
  "EVT-06-L01": ["EXP-04", "AN-11"],
  "EVT-06-L02": ["EXP-04", "AN-08"],
  "EVT-06-L03": ["EXP-04", "AN-11"],
  "EVT-06-L04": ["EXP-05"],
  "EVT-07-L01": ["EXP-01", "AN-11"],
  "EVT-07-L02": ["EXP-05", "AN-11"],
  "EVT-07-L03": ["EXP-04", "AN-08"],
  "EVT-08-L01": ["EXP-01", "AN-11"],
  "EVT-08-L02": ["EXP-04", "AN-08"],
  "EVT-08-L03": ["EXP-02", "AN-11"],
  "EVT-08-L04": ["EXP-05"],
  "EVT-08-L05": ["EXP-02", "AN-11"],
  "EVT-09-L01": ["EXP-04", "AN-12"],
  "EVT-09-L02": ["EXP-03", "AN-11"],
  "EVT-09-L03": ["EXP-01", "AN-12"],
  "EVT-09-L04": ["EXP-05"],
  "EVT-09-L05": ["EXP-05", "AN-12"],
  "EVT-10-L01": ["EXP-02", "AN-12", "AN-13"],
  "EVT-10-L02": ["EXP-02", "AN-11"],
  "EVT-10-L03": ["EXP-02", "AN-12"],
  "EVT-10-L04": ["EXP-04", "AN-08"],
  "EVT-10-L05": ["EXP-02", "AN-12"],
  "EVT-10-L06": ["EXP-02", "AN-12"],
  "EVT-11-L01": ["EXP-03"],
  "EVT-11-L02": ["EXP-02", "AN-11"],
  "EVT-11-L03": ["EXP-04", "AN-08"],
  "EVT-11-L04": ["EXP-05"],
  "EVT-11-L05": ["EXP-02", "AN-11"],
  "TUT-01-L01": ["EXP-01", "AN-11"],
  "TUT-02-L01": ["EXP-01", "AN-11"],
  "TUT-03-L01": ["EXP-01", "AN-11"],
  "TUT-04-L01": ["EXP-01", "AN-11"],
  "SUP-01-L01": ["EXP-04", "AN-11"],
  "SUP-02-L01": ["EXP-01", "AN-11"],
  "SUP-03-L01": ["EXP-01", "AN-11"],
};

// Each segment is [waveform, start Hz, end Hz, duration seconds, offset seconds].
const notes=(frequencies,duration)=>frequencies.map((hz,index)=>['sine',hz,hz,duration,index*duration]);
export const soundPlans = {
  gravity:[['sine',440,660,.08,0]],
  move:[['sine',280,380,.1,0]],
  stop:[['triangle',160,100,.07,0]],
  key:notes([523,784,1047],.06),
  gate:[['triangle',220,440,.18,0]],
  fail:[['sine',420,120,.3,0]],
  clear:notes([523.25,659.25,783.99,1046.5],.1625),
  menu:[['sine',600,600,.05,0]],
  story:[['sine',500,500,.05,0]],
};
