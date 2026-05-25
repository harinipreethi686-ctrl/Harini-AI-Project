import React, { useCallback, useEffect, useRef, useState } from "react";
import styles from "../styles/UploadReport.module.css";
import { pdfjs, Document, Page } from 'react-pdf';
import "react-pdf/dist/esm/Page/TextLayer.css";
import { 
  FaFileUpload, 
  FaChevronCircleLeft, 
  FaChevronCircleRight, 
  FaMicrophone, 
  FaVolumeUp, 
  FaVolumeMute, 
  FaSync, 
  FaDna, 
  FaHeartbeat, 
  FaBrain, 
  FaGlobe,
  FaArrowRight,
  FaBookMedical,
  FaPills,
  FaVirus,
  FaCapsules
} from "react-icons/fa";
import html2canvas from "html2canvas";
import TextareaAutosize from 'react-textarea-autosize';
import api from "../services/api";
import { clamp, getBioDigitalUrl } from "../utils/biodigital";

import pdfWorker from 'pdfjs-dist/build/pdf.worker.entry';

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;

export let Selection;
(function (Selection) {
  Selection["None"] = "None";
  Selection["Clicked"] = "Clicked";
  Selection["Dragging"] = "Dragging";
  Selection["Selected"] = "Selected";
})(Selection || (Selection = {}));

// Hook for click & drag selection on the PDF
export const useClickToSelect = () => {
  const [selection, setSelection] = useState(Selection.None);
  const [node, setNode] = useState();
  const [{ dx, dy }, setOffset] = useState({ dx: 0, dy: 0 });
  const [{ startX, startY }, setStartPosition] = useState({ startX: 0, startY: 0 });

  const ref = useCallback(nodeEle => {
    setNode(nodeEle);
  }, []);

  const handleMouseDown = useCallback(
    e => {
      if (!node) return;
      const eleRect = node.getBoundingClientRect();
      const startRelativePos = {
        startX: e.clientX - eleRect.left,
        startY: e.clientY - eleRect.top
      };
      setOffset({ dx: 0, dy: 0 });
      setStartPosition(startRelativePos);
      const startPos = { x: e.clientX, y: e.clientY };
      setSelection(Selection.Clicked);

      const handleMouseMove = e => {
        let dx = e.clientX - startPos.x;
        let dy = e.clientY - startPos.y;
        const maxX = eleRect.width - startRelativePos.startX;
        const maxY = eleRect.height - startRelativePos.startY;
        dx = clamp(dx, 0, maxX);
        dy = clamp(dy, 0, maxY);

        setOffset({ dx, dy });
        setSelection(Selection.Dragging);
        updateCursor();
      };

      const handleMouseUp = () => {
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
        setSelection(Selection.Selected);
        resetCursor();
      };

      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    },
    [node]
  );

  const handleTouchStart = useCallback(
    e => {
      if (!node) return;
      const touch = e.touches[0];
      const eleRect = node.getBoundingClientRect();
      const startRelativePos = {
        startX: touch.clientX - eleRect.left,
        startY: touch.clientY - eleRect.top
      };
      setOffset({ dx: 0, dy: 0 });
      setStartPosition(startRelativePos);
      const startPos = { x: touch.clientX, y: touch.clientY };
      setSelection(Selection.Clicked);

      const handleTouchMove = e => {
        if (!node) return;
        const touch = e.touches[0];
        let dx = touch.clientX - startPos.x;
        let dy = touch.clientY - startPos.y;
        const maxX = eleRect.width - startRelativePos.startX;
        const maxY = eleRect.height - startRelativePos.startY;
        dx = clamp(dx, 0, maxX);
        dy = clamp(dy, 0, maxY);

        setOffset({ dx, dy });
        setSelection(Selection.Dragging);
        updateCursor();
      };

      const handleTouchEnd = () => {
        document.removeEventListener("touchmove", handleTouchMove);
        document.removeEventListener("touchend", handleTouchEnd);
        setSelection(Selection.Selected);
        resetCursor();
      };

      document.addEventListener("touchmove", handleTouchMove);
      document.addEventListener("touchend", handleTouchEnd);
    },
    [node]
  );

  const updateCursor = () => {
    document.body.style.cursor = "crosshair";
    document.body.style.userSelect = "none";
  };

  const resetCursor = () => {
    document.body.style.removeProperty("cursor");
    document.body.style.removeProperty("user-select");
  };

  useEffect(() => {
    if (!node) return;
    node.addEventListener("mousedown", handleMouseDown);
    node.addEventListener("touchstart", handleTouchStart);
    return () => {
      node.removeEventListener("mousedown", handleMouseDown);
      node.removeEventListener("touchstart", handleTouchStart);
    };
  }, [node, handleMouseDown, handleTouchStart]);

  return [ref, dx, dy, startX, startY, selection];
};

export const mergeRefs = refs => {
  return value => {
    refs.forEach(ref => {
      if (typeof ref === "function") {
        ref(value);
      } else if (ref != null) {
        ref.current = value;
      }
    });
  };
};

// No presets remaining. Users must upload clinical report PDF to initialize biomapping.

// Anatomical sub-region positions within the BioDigital 3D organ view frame (percentage of iframe size)
const ORGAN_PROBLEM_REGIONS = {
  lungs:      { x: 50, y: 68, w: 54, h: 24, label: 'Lower Lobar Region',      subLabel: 'Active Inflammatory / Infection Site' },
  heart:      { x: 45, y: 57, w: 46, h: 36, label: 'Ventricular Chamber',    subLabel: 'Cardiac Stress Zone' },
  kidneys:    { x: 50, y: 47, w: 42, h: 30, label: 'Renal Pelvis',           subLabel: 'Calculi Formation Site' },
  pancreas:   { x: 54, y: 50, w: 48, h: 30, label: 'Pancreatic Islets',      subLabel: 'Beta Cell Deficiency Region' },
  brain:      { x: 50, y: 40, w: 54, h: 40, label: 'Cerebral Cortex',        subLabel: 'Neural Impairment Zone' },
  liver:      { x: 52, y: 50, w: 56, h: 42, label: 'Hepatic Parenchyma',     subLabel: 'Metabolic Impact Zone' },
  stomach:    { x: 50, y: 50, w: 52, h: 46, label: 'Gastric Body',           subLabel: 'Mucosal Layer' },
  intestines: { x: 50, y: 55, w: 56, h: 50, label: 'Intestinal Wall',        subLabel: 'Digestive Tract Region' },
};

// Real-time translation dictionary for fallback offline mode
const TRANSLATION_DB = {
  lungs: {
    English: {
      summary: "The report indicates a pulmonary inflammatory process or active infection in the lower lobes of the lungs.",
      explanation: "A lung infection (pneumonia) causes the microscopic air sacs in your lungs (alveoli) to fill with fluid or pus. This hinders the transfer of oxygen into your bloodstream, leading to shortness of breath, a high white blood cell count, and persistent coughing."
    },
    Spanish: {
      summary: "El informe indica un proceso inflamatorio pulmonar o una infección activa en los lóbulos inferiores de los pulmones.",
      explanation: "Una infección pulmonar (neumonía) hace que los sacos de aire microscópicos en sus pulmones (alvéolos) se llenen de líquido o pus. Esto dificulta la transferencia de oxígeno a su torrente sanguíneo, lo que provoca dificultad para respirar, un recuento elevado de glóbulos blancos y tos de pecho persistente."
    },
    French: {
      summary: "Le rapport indique un processus inflammatoire pulmonaire ou une infection active dans les lobes inférieurs des poumons.",
      explanation: "Une infection pulmonaire (pneumonie) provoque le remplissage des sacs d'air microscopiques dans vos poumons (alvéoles) avec du liquide ou du pus. Cela entrave le transfert d'oxygène dans votre sang, entraînant un essoufflement, un nombre élevé de globules blancs et une toux persistante."
    },
    German: {
      summary: "Der Bericht weist auf einen entzündlichen Prozess in der Lunge oder eine aktive Infektion in den unteren Lungenlappen hin.",
      explanation: "Eine Lungeninfektion (Lungenentzündung) führt dazu, dass sich die mikroskopisch kleinen Lungenbläschen (Alveolen) mit Flüssigkeit oder Eiter füllen. Dies behindert die Sauerstoffübertragung in Ihre Blutbahn, was zu Atemnot, einer erhöhten Anzahl weißer Blutkörperchen und anhaltendem Husten führt."
    },
    Hindi: {
      summary: "रिपोर्ट फेफड़ों के निचले हिस्से में सूजन या सक्रिय संक्रमण का संकेत देती है।",
      explanation: "फेफड़ों का संक्रमण (न्यूमोनिया) आपके फेफड़ों में सूक्ष्म वायु थैलियों (एल्विओली) को तरल पदार्थ या मवाद से भर देता है। यह आपके रक्तप्रवाह में ऑक्सीजन के हस्तांतरण को बाधित करता है, जिससे सांस लेने में तकलीफ, सफेद रक्त कोशिकाओं की उच्च संख्या और लगातार खांसी होती है।"
    },
    Japanese: {
      summary: "レポートは、肺の下葉における肺の炎症プロセスまたは活動性感染を示しています。",
      explanation: "肺感染症（肺炎）は、肺の微細な気嚢（肺胞）を体液や膿で満たします。これにより、血液中への酸素の移動が妨げられ、息切れ、白血球数の増加、および持続的な咳が引き起こされます。"
    }
  },
  kidneys: {
    English: {
      summary: "A mineral deposit (stone) has been detected in the kidney region, causing acute pain and localized inflammation.",
      explanation: "Kidney stones form when waste chemicals in the urine crystallize. A stone passing or lodged in the renal passages blocks the flow of urine, leading to stretching of the kidney tissue, radiating back pain, and micro-bleeding (hematuria)."
    },
    Spanish: {
      summary: "Se ha detectado un depósito mineral (cálculo) en la región renal, que provoca dolor agudo e inflamación localizada.",
      explanation: "Los cálculos renales se forman cuando los productos químicos de desecho en la orina se cristalizan. Un cálculo que pasa o se aloja en los conductos renales bloquea el flujo de orina, lo que provoca el estiramiento del tejido renal, dolor de espalda irradiado y microsangrado (hematuria)."
    },
    French: {
      summary: "Un dépôt minéral (calcul) a été détecté dans la région rénale, provoquant une douleur aiguë et une inflammation localisée.",
      explanation: "Les calculs réno-vésicaux se forment lorsque les déchets chimiques dans l'urine se cristallisent. Un calcul qui passe ou se loge dans les voies rénales bloque le flux d'urine, entraînant un étirement du tissu rénal, une douleur dorsale irradiante et des micro-saignements (hématurie)."
    },
    German: {
      summary: "In der Nierenregion wurde eine Mineralablagerung (Stein) festgestellt, die akute Schmerzen und lokale Entzündungen verursacht.",
      explanation: "Nierensteine bilden sich, wenn Abfallchemikalien im Urin kristallisieren. Ein Stein, der die Nierenpassagen passiert oder sich dort festsetzt, blockiert den Urinfluss, was zu einer Dehnung des Nierengewebes, ausstrahlenden Rückenschmerzen und Mikroblutungen (Hämaturie) führt."
    },
    Hindi: {
      summary: "गुर्दे के क्षेत्र में एक खनिज जमाव (पथरी) का पता चला है, जिससे तेज दर्द और स्थानीय सूजन हो रही है।",
      explanation: "गुर्दे की पथरी तब बनती है जब मूत्र में अपशिष्ट रसायन क्रिस्टलीकृत हो जाते हैं। गुर्दे के मार्ग में फंसी पथरी मूत्र के प्रवाह को अवरुद्ध करती है, जिससे गुर्दे के ऊतकों में खिंचाव, पीठ दर्द और सूक्ष्म रक्तस्राव (हेमट्यूरिया) होता है।"
    },
    Japanese: {
      summary: "腎臓領域に鉱物沈着物（結石）が検出され、急性の痛みと局所的な炎症を引き起こしています。",
      explanation: "尿中の廃棄化学物質が結晶化すると腎臓結石が形成されます。腎管を通過する結石または留まった結石は尿の流れを遮断し、腎組織の引き伸ばし、放射状の背中の痛み、および微小出血（血尿）を引き起こします。"
    }
  },
  pancreas: {
    English: {
      summary: "Laboratory analysis reveals significantly elevated blood glucose and high HbA1c levels, indicating insulin resistance or metabolic diabetes.",
      explanation: "The pancreas is responsible for secreting insulin, a hormone that regulates blood sugar levels. When the body becomes insulin-resistant or the pancreas cannot keep up, glucose accumulates in the bloodstream, placing long-term stress on blood vessels and organs."
    },
    Spanish: {
      summary: "El análisis de laboratorio revela niveles de glucosa en sangre significativamente elevados y niveles altos de HbA1c, lo que indica resistencia a la insulina o diabetes metabólica.",
      explanation: "El páncreas es responsable de secretar insulina, una hormona que regula los niveles de azúcar en la sangre. Cuando el cuerpo se vuelve resistente a la insulina o el páncreas no puede mantener el ritmo, la glucosa se acumula en el torrente sanguíneo, lo que genera estrés a largo plazo en los vasos sanguíneos y los órganos."
    },
    French: {
      summary: "L'analyse de laboratoire révèle une glycémie significativement élevée et des taux d'HbA1c élevés, indiquant une résistance à l'insuline ou un diabète métabolique.",
      explanation: "Le pancréas est responsable de la sécrétion d'insuline, une hormone qui régule le taux de sucre dans le sang. Lorsque l'organisme devient résistant à l'insuline ou que le pancréas ne parvient pas à suivre, le glucose s'accumule dans le sang, exerçant un stress à long terme sur les vaisseaux sains et les organes."
    },
    German: {
      summary: "Die Laboranalyse zeigt einen signifikant erhöhten Blutzuckerspiegel und hohe HbA1c-Werte, was auf eine Insulinresistenz oder metabolischen Diabetes hindeutet.",
      explanation: "Die Bauchspeicheldrüse ist für die Ausschüttung von Insulin verantwortlich, einem Hormon, das den Blutzuckerspiegel reguliert. Wenn der Körper insulinresistent wird oder die Bauchspeicheldrüse nicht mehr hinterherkommt, sammelt sich Glukose im Blutkreislauf an, was die Blutgefäße und Organe langfristig belastet."
    },
    Hindi: {
      summary: "प्रयोगशाला विश्लेषण से पता चलता है कि रक्त शर्करा (ग्लूकोज) और HbA1c का स्तर काफी बढ़ा हुआ है, जो इंसulin प्रतिरोध या चयापचय मधुमेह का संकेत देता है।",
      explanation: "अग्न्याशय (पैनक्रियाज) इंसुलिन को स्रावित करने के लिए जिम्मेदार है, जो एक हार्मोन है जो रक्त शर्करा के स्तर को नियंत्रित करता है। जब शरीर इंसुलिन-प्रतिरोधी हो जाता है या अग्न्याशय तालमेल नहीं रख पाता है, तो रक्तप्रवाह में ग्लूकोज जमा हो जाता है, जिससे रक्त वाहिकाओं और अंगों पर दीर्घकालिक तनाव पड़ता है।"
    },
    Japanese: {
      summary: "実験室分析により、血糖値の大幅な上昇と高いHbA1cレベルが明らかになり、インスリン抵抗性または代謝性糖尿病を示しています。",
      explanation: "膵臓は、血糖値を調節するホルモンであるインスリンの分泌を担当しています。体がインスリン抵抗性になるか、膵臓が追いつかなくなると、グルコースが血流に蓄積し、血管や臓器に長期的なストレスを与えます。"
    }
  },
  heart: {
    English: {
      summary: "The analysis shows general physiological indicators within normal bounds, with minor workload changes.",
      explanation: "Your key metabolic and cardiovascular stats look good. The heart, circulation channels, and primary filter organs are maintaining stable homeostasis. Continue standard healthy guidelines."
    },
    Spanish: {
      summary: "El análisis muestra indicadores fisiológicos generales dentro de los límites normales, con cambios menores en la carga de trabajo.",
      explanation: "Sus estadísticas metabólicas y cardiovasculares clave se ven bien. El corazón, los canales de circulación y los órganos de filtración primaria mantienen una homeostasis estable. Continúe con las pautas saludables estándar."
    },
    French: {
      summary: "L'analyse montre des indicateurs physiologiques généraux dans les limites normales, avec des changements mineurs de la charge de travail.",
      explanation: "Vos principales statistiques métaboliques et cardiovasculaires semblent bonnes. Le cœur, les canaux de circulation et les principaux organes de filtration maintiennent une homéostasie stable. Continuez les directives de santé standard."
    },
    German: {
      summary: "Die Analyse zeigt allgemeine physiologische Indikatoren innerhalb des Normalbereichs, mit geringfügigen Änderungen der Arbeitsbelastung.",
      explanation: "Ihre wichtigsten Stoffwechsel- und Herz-Kreislauf-Werte sehen gut aus. Das Herz, die Kreislaufkanäle und die primären Filterorgane behalten eine stabile Homöostase bei. Führen Sie die üblichen Richtlinien für ein gesundes Leben fort."
    },
    Hindi: {
      summary: "विश्लेषण सामान्य शारीरिक संकेतकों को सामान्य सीमा के भीतर दिखाता है, जिसमें मामूली कार्यभार परिवर्तन होते हैं।",
      explanation: "आपके प्रमुख चयापचय और हृदय संबंधी आंकड़े अच्छे दिख रहे हैं। हृदय, परिसंचरण चैनल और प्राथमिक फिल्टर अंग स्थिर होमियोस्टैसिस बनाए रख रहे हैं। मानक स्वस्थ दिशानिर्देशों का पालन करना जारी रखें।"
    },
    Japanese: {
      summary: "分析結果は、ワークロードのわずかな変化を伴うものの、一般的な生理学的指標が正常範囲内であることを示しています。",
      explanation: "主要な代謝および心血管系の数値は良好です。心臓、循環経路、および主要なフィルター器官は安定した恒常性を維持しています。標準的な健康ガイドラインを継続してください。"
    }
  }
};

const OrganDescriptions = {
  brain: "Brain: Central nervous system controller. Monitors somatic activity, processes neurotransmitters, and coordinates cognitive output.",
  heart: "Heart: Double-circulating pump. Drives arterial oxygenation and blood cell distribution channels.",
  lungs: "Lungs: Dual pulmonary lobes. Governs respiratory gas ventilation and hemoglobin aeration.",
  liver: "Liver: Primary chemical refinery. Regulates glucose storage, blood toxin filtration, and protein metabolism.",
  stomach: "Stomach: Gastric reservoir. Breaks down nutritional intake using concentrated hydrochloric acid.",
  pancreas: "Pancreas: Dual-functional gland. Controls glucose homeostasis by secreting insulin and glucagon.",
  kidneys: "Kidneys: Bilateral filtration nodes. Balances extracellular fluid levels, regulates blood pressure, and excretes urea."
};


const UploadReport = () => {
  // Crop / Drag-to-select states
  const containerRef = useRef();
  const [clickToSelectRef, dx, dy, startX, startY, selection] = useClickToSelect();
  const containerMergedRef = mergeRefs([containerRef, clickToSelectRef]);
  const [askImg, setAskImg] = useState(null);

  // Layout and view tabs
  const [activeTab, setActiveTab] = useState("3d"); // "3d" or "pdf"
  const [activeOrgan, setActiveOrgan] = useState(null);

  // Telemetry details focus (overriding report focus if clicked manually)
  const [focusedOrganDetail, setFocusedOrganDetail] = useState(null);

  // File loading states
  const [file, setFile] = useState(null);
  const [numPages, setNumPages] = useState(null);
  const [pageNum, setPageNum] = useState(1);
  const [pageText, setPageText] = useState("");
  const [pdfDoc, setPdfDoc] = useState(null);

  // Scan HUD Progress Simulation
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStatusText, setScanStatusText] = useState("");

  // Analysis result
  const [analysisData, setAnalysisData] = useState(null);

  // Multi-organ gallery: array of { organ, role, note }
  const [organGallery, setOrganGallery] = useState([]);

  // PDF problem highlighting
  const [showProblemHighlights, setShowProblemHighlights] = useState(false);

  // Compute keywords to highlight from analysis (abnormal indicators + condition words)
  const getProblemKeywords = () => {
    if (!analysisData) return [];
    const keywords = new Set();
    const stopWords = ['with', 'and', 'the', 'for', 'from', 'that', 'this', 'have', 'not', 'lobar', 'lobe'];

    analysisData.condition.split(/[\s/&()-]+/).forEach(word => {
      const w = word.trim().replace(/[()]/g, '');
      if (w.length >= 4 && !stopWords.includes(w.toLowerCase())) {
        keywords.add(w);
      }
    });

    if (analysisData.indicators) {
      analysisData.indicators
        .filter(ind => ind.status !== 'normal')
        .forEach(ind => {
          ind.name.split(/[\s()/]+/).forEach(word => {
            if (word.length >= 4 && !stopWords.includes(word.toLowerCase())) {
              keywords.add(word);
            }
          });
          // Also add the abnormal value itself (numeric portion)
          const numMatch = ind.value.match(/[\d.]+/);
          if (numMatch) keywords.add(numMatch[0]);
        });
    }

    return Array.from(keywords);
  };

  // Chatbot states
  const [question, setQuestion] = useState("");
  const [chatMessages, setChatMessages] = useState([
    {
      sender: 'octo',
      text: "Hello! I am Dr. Octo, your cybernetic medical AI assistant. Drag-and-drop or upload your medical report (PDF) to begin. I will automatically extract the clinical text, compile your diagnostics, and generate a realistic 3D anatomical visualization.",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [chatLoading, setChatLoading] = useState(false);

  // Multilingual & Speech Settings
  const [selectedLang, setSelectedLang] = useState("English");
  const [speechEnabled, setSpeechEnabled] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);

  // --- HTML Canvas capture for specific region crop ---
  useEffect(() => {
    const container = containerRef.current;
    if (!container || selection !== Selection.Selected || dx === 0 || dy === 0) {
      return;
    }
    html2canvas(container, {
      x: startX,
      y: startY,
      width: dx,
      height: dy,
    }).then((canvas) => {
      const img = canvas.toDataURL("image/png");
      setAskImg(img);
    });
  }, [dx, dy, startX, startY, selection]);

  // Speech Recognition hook initialization
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onstart = () => {
        setIsListening(true);
      };

      rec.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setQuestion(transcript);
      };

      rec.onerror = (event) => {
        console.error("Speech recognition error:", event.error);
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    }
  }, []);

  // Text-To-Speech Synthesis helper
  const speakText = (text) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (!speechEnabled) return;

    const cleanText = text.replace(/[*#_`]/g, ''); // Strip markdown chars
    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    // Choose appropriate voice
    const voices = window.speechSynthesis.getVoices();
    let selectedVoice = voices.find(voice => 
      voice.name.toLowerCase().includes('google') || 
      voice.name.toLowerCase().includes('female')
    );
    if (!selectedVoice && voices.length > 0) {
      selectedVoice = voices[0];
    }
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    // Set voice language
    const langMap = {
      English: 'en-US',
      Spanish: 'es-ES',
      French: 'fr-FR',
      German: 'de-DE',
      Hindi: 'hi-IN',
      Japanese: 'ja-JP'
    };
    utterance.lang = langMap[selectedLang] || 'en-US';

    window.speechSynthesis.speak(utterance);
  };

  // Voice synthesis read-aloud toggle
  const toggleSpeech = () => {
    const nextVal = !speechEnabled;
    setSpeechEnabled(nextVal);
    if (!nextVal) {
      window.speechSynthesis.cancel();
    } else {
      speakText("Voice assistance system activated.");
    }
  };

  // Speech input toggle
  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert("Speech recognition is not supported in this browser. Please try Google Chrome.");
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
    }
  };

  // Load PDF and extract page contents
  const onDocumentLoadSuccess = (pdf) => {
    setNumPages(pdf.numPages);
    setPdfDoc(pdf);
    setPageNum(1);
  };

  useEffect(() => {
    if (!pdfDoc || !pageNum) return;
    pdfDoc.getPage(pageNum)
      .then(page => page.getTextContent())
      .then(textContent => {
        const text = textContent.items.map(item => item.str).join(" ");
        console.log("Extracted page text successfully, length:", text.length);
        setPageText(text);
        
        // Trigger automated scan of extracted PDF text
        triggerScanPipeline(text);
      })
      .catch(err => {
        console.error("Error extracting page text: ", err);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageNum, pdfDoc]);

  // Next/Prev PDF pages
  const nextPage = () => {
    if (pageNum < numPages) {
      setPageNum(pageNum + 1);
    }
  };

  const previousPage = () => {
    if (pageNum > 1) {
      setPageNum(pageNum - 1);
    }
  };

  // Trigger scanning HUD animation & analysis
  const triggerScanPipeline = (textToAnalyze) => {
    if (!textToAnalyze || textToAnalyze.trim() === "") return;

    setIsScanning(true);
    setScanProgress(0);
    setFocusedOrganDetail(null);

    // Call endpoint in background
    api.analyzeReportText(textToAnalyze)
      .then((response) => {
        const responseData = response.data;
        if (responseData && responseData.success && responseData.data) {
          // Increment progress bar over 1.5s
          let progressVal = 0;
          const interval = setInterval(() => {
            progressVal += 5;
            setScanProgress(progressVal);

            // Log update strings
            if (progressVal <= 25) {
              setScanStatusText("[OCR Engine]: Parsing PDF text structures...");
            } else if (progressVal <= 50) {
              setScanStatusText("[NLP Model]: Identifying clinical biomarkers & metabolic abnormalities...");
            } else if (progressVal <= 75) {
              setScanStatusText("[Bio-Mapper]: Plotting anatomical indices onto 3D grid nodes...");
            } else if (progressVal < 100) {
              setScanStatusText("[Telemetry]: Initializing volumetric holographic rendering...");
            } else {
              clearInterval(interval);
              setIsScanning(false);
              setAnalysisData(responseData.data);
              setActiveOrgan(responseData.data.organ);
              setShowProblemHighlights(true); // Auto-enable red box highlights on PDF

              // Populate organ gallery from affectedOrgans or fallback to primary only
              const gallery = responseData.data.affectedOrgans && responseData.data.affectedOrgans.length > 0
                ? responseData.data.affectedOrgans
                : [{ organ: responseData.data.organ, role: 'primary', note: 'Primary affected organ' }];
              setOrganGallery(gallery);

              // Push system chat notification from Dr. Octo
              setChatMessages(prev => [
                ...prev,
                {
                  sender: 'octo',
                  text: `Diagnostics complete. Detected: **${responseData.data.condition}** affecting the **${responseData.data.organ.toUpperCase()}**. Holographic nodes resolved.`,
                  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                }
              ]);
              
              speakText(`Diagnostics complete. Mapped condition: ${responseData.data.condition}.`);
            }
          }, 75);
        } else {
          setIsScanning(false);
          alert("Failed to analyze report text. Please verify your backend server.");
        }
      })
      .catch((error) => {
        console.error("Text analysis API error:", error);
        setIsScanning(false);
        alert("An error occurred during medical analysis processing.");
      });
  };

  // Preset selectors removed. Manual and drag-drop upload pipeline active.

  // Custom manual organ click details focus
  const handleSelectOrgan = (organKey) => {
    setActiveOrgan(organKey);
    
    // If it is the organ affected in the report, focus on report diagnostics. Else, show generic organ details.
    if (analysisData && analysisData.organ === organKey) {
      setFocusedOrganDetail(null);
    } else {
      setFocusedOrganDetail({
        name: organKey.toUpperCase(),
        description: OrganDescriptions[organKey] || `Diagnostic Telemetry online for ${organKey.toUpperCase()}. Metrics normal.`
      });
    }
  };

  // Select text boundary extraction
  const getSelectedText = () => {
    const container = containerRef.current;
    if (!container || selection !== Selection.Selected || dx === 0 || dy === 0) {
      return "";
    }
    
    const spans = container.querySelectorAll(".react-pdf__Page__textContent span");
    const selectedTexts = [];
    
    const selLeft = startX;
    const selRight = startX + dx;
    const selTop = startY;
    const selBottom = startY + dy;
    
    spans.forEach(span => {
      const spanRect = span.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      
      const spanLeft = spanRect.left - containerRect.left;
      const spanRight = spanRect.right - containerRect.left;
      const spanTop = spanRect.top - containerRect.top;
      const spanBottom = spanRect.bottom - containerRect.top;
      
      const overlapX = Math.max(0, Math.min(selRight, spanRight) - Math.max(selLeft, spanLeft));
      const overlapY = Math.max(0, Math.min(selBottom, spanBottom) - Math.max(selTop, spanTop));
      
      if (overlapX > 0 && overlapY > 0) {
        selectedTexts.push(span.textContent);
      }
    });
    
    return selectedTexts.join(" ");
  };

  // Submit Chat Message
  const handleAsk = (e) => {
    if (e) e.preventDefault();
    if (question.trim() === "") return;

    const chatQuestion = question;
    const isCroppedQuery = !!askImg;

    // Append User message
    const userMsg = {
      sender: 'user',
      text: chatQuestion,
      crop: askImg,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setChatMessages(prev => [...prev, userMsg]);
    setQuestion("");
    setChatLoading(true);

    // Multilingual AI support append if translated language is selected
    const finalQuestion = selectedLang !== "English" 
      ? `${chatQuestion} (Answer strictly in ${selectedLang} language)` 
      : chatQuestion;

    if (isCroppedQuery) {
      // 1. Specific Cropped region analyzer
      const selectedText = getSelectedText() || pageText;
      api.analyzeReportImage(askImg, finalQuestion, selectedText)
        .then((response) => {
          setChatLoading(false);
          const responseData = response.data;
          if (responseData && responseData.success && responseData.data) {
            const answerText = responseData.data.answer;
            setChatMessages(prev => [
              ...prev,
              {
                sender: 'octo',
                text: answerText,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              }
            ]);
            speakText(answerText);
          } else {
            setChatMessages(prev => [
              ...prev,
              {
                sender: 'octo',
                text: "My neural filters encountered a timeout. Please re-select the diagnostic crop.",
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              }
            ]);
          }
        })
        .catch((error) => {
          console.error(error);
          setChatLoading(false);
          setChatMessages(prev => [
            ...prev,
            {
              sender: 'octo',
              text: "Communication relay failure. Verify backend server is running.",
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            }
          ]);
        });
      
      // Clear image crop once asked
      setAskImg(null);
    } else {
      // 2. General clinical chat query
      const reportContext = analysisData 
        ? `Condition: ${analysisData.condition}. Affected Organ: ${analysisData.organ}. Diagnostic Summary: ${analysisData.summary}.`
        : "No report currently loaded.";

      api.chat(finalQuestion, reportContext)
        .then((response) => {
          setChatLoading(false);
          const responseData = response.data;
          if (responseData && responseData.success && responseData.data) {
            const replyText = responseData.data.aiResponse;
            setChatMessages(prev => [
              ...prev,
              {
                sender: 'octo',
                text: replyText,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              }
            ]);
            speakText(replyText);
          }
        })
        .catch((error) => {
          console.error(error);
          setChatLoading(false);
          setChatMessages(prev => [
            ...prev,
            {
              sender: 'octo',
              text: "A connection timeout occurred. Ensure process instances are active.",
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            }
          ]);
        });
    }
  };

  // Helper to handle custom file upload
  const handleFileUpload = (e) => {
    const uploadedFile = e.target.files[0];
    if (uploadedFile) {
      setFile(uploadedFile);
      setAnalysisData(null);
      setOrganGallery([]);
      setShowProblemHighlights(false);
      setActiveTab("pdf"); // Automatically switch to show original document rendering
    }
  };

  // Local Translated Summaries selector lookup
  const getDisplaySummary = () => {
    if (!analysisData) return "";
    const organ = analysisData.organ;
    if (TRANSLATION_DB[organ] && TRANSLATION_DB[organ][selectedLang]) {
      return TRANSLATION_DB[organ][selectedLang].summary;
    }
    return analysisData.summary;
  };

  const getDisplayExplanation = () => {
    if (!analysisData) return "";
    const organ = analysisData.organ;
    if (TRANSLATION_DB[organ] && TRANSLATION_DB[organ][selectedLang]) {
      return TRANSLATION_DB[organ][selectedLang].explanation;
    }
    return analysisData.explanation;
  };

  return (
    <div className={styles.main}>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Cybernetic Diagnostics</h1>
        <p className={styles.pageSubtitle}>Futuristic AI-Powered 3D Medical Report Visualization & Clinical Telemetry</p>
      </div>

      {/* --- Top Section: Interactive Upload & Presets --- */}
      <div className={styles.topSection}>
        <div className={styles.uploadGrid}>
          {/* File drag-drop input */}
          <div className={styles.dragDropZone}>
            <input 
              type="file" 
              accept=".pdf" 
              className={styles.uploadInput} 
              onChange={handleFileUpload} 
            />
            <FaFileUpload className={styles.uploadIcon} />
            <p className={styles.uploadText}>Deploy Clinical Report (PDF)</p>
            <p className={styles.uploadSubtext}>Drag & drop file or click to browse local volume</p>
          </div>
        </div>

        {/* HUD Scanner Status Panel */}
        {isScanning && (
          <div className={styles.progressBarHUD}>
            <div className={styles.progressHeader}>
              <span className={styles.scanText}>CYBER DIAGNOSTICS: RUNNING COGNITIVE BIOMAPPING</span>
              <span>{scanProgress}%</span>
            </div>
            <div className={styles.progressBarOuter}>
              <div className={styles.progressBarInner} style={{ width: `${scanProgress}%` }} />
            </div>
            <p className={styles.hudLog}>{scanStatusText}</p>
          </div>
        )}
      </div>

      {/* --- Center Grid: 3D Hologram Viewer vs AI Insights --- */}
      <div className={styles.centerGrid}>
        {/* Left Column: Tabbed View (3D Hologram vs source PDF) */}
        <div className={styles.leftCol}>
          <div className={styles.visualizerCard}>
            <div className={styles.visualizerHeader}>
              <h3 className={styles.cardTitle}>Telemetry Visualization</h3>
              <div className={styles.tabSelector}>
                <button 
                  className={`${styles.tabBtn} ${activeTab === '3d' ? styles.tabBtnActive : ''}`}
                  onClick={() => setActiveTab("3d")}
                >
                  3D View
                </button>
                <button 
                  className={`${styles.tabBtn} ${activeTab === 'pdf' ? styles.tabBtnActive : ''} ${!file ? styles.tabBtnDisabled : ''}`}
                  onClick={() => file && setActiveTab("pdf")}
                  disabled={!file}
                >
                  Original Report
                </button>
              </div>
            </div>

            <div className={styles.viewerFrame}>
              {activeTab === '3d' ? (
                <>
                  <div className={styles.real3dContainer}>
                    {activeOrgan ? (
                      <>
                        <iframe
                          id="embedded-human"
                          title={`3D Anatomy: ${activeOrgan}`}
                          src={getBioDigitalUrl(activeOrgan)}
                          allowFullScreen={true}
                          loading="lazy"
                          className={styles.real3dViewer}
                        />
                        {/* Disease info overlay on top of the 3D view */}
                        {analysisData && (
                          <div className={styles.disease3dOverlay}>
                            <div className={styles.disease3dBadge}>
                              <FaVirus className={styles.disease3dIcon} />
                              <div className={styles.disease3dInfo}>
                                <span className={styles.disease3dLabel}>DETECTED CONDITION</span>
                                <span className={styles.disease3dName}>{analysisData.condition}</span>
                              </div>
                            </div>
                            <div className={styles.disease3dOrganTag}>
                              <span className={styles.disease3dOrganDot} style={{
                                background: analysisData.severity === 'severe' ? '#ef4444' : analysisData.severity === 'moderate' ? '#fbbf24' : '#22c55e',
                                boxShadow: `0 0 8px ${analysisData.severity === 'severe' ? '#ef4444' : analysisData.severity === 'moderate' ? '#fbbf24' : '#22c55e'}`
                              }} />
                              <span>{analysisData.organ.toUpperCase()} &nbsp;·&nbsp; {analysisData.severity.toUpperCase()}</span>
                            </div>
                          </div>
                        )}

                        {/* Red problem region box overlaid on the 3D model */}
                        {analysisData && (() => {
                          const isPrimary = activeOrgan === analysisData.organ;
                          const regionOrgan = activeOrgan || analysisData.organ;
                          const region = ORGAN_PROBLEM_REGIONS[regionOrgan] || ORGAN_PROBLEM_REGIONS['heart'];
                          const boxColor = isPrimary
                            ? (analysisData.severity === 'severe' ? '#ef4444' : analysisData.severity === 'moderate' ? '#fbbf24' : '#22c55e')
                            : '#f97316';
                          const regionLabel = isPrimary ? region.label : `${(regionOrgan).toUpperCase()} — Secondary Impact`;
                          const regionSub = isPrimary ? region.subLabel : 'Physiologically connected to primary condition';
                          return (
                            <div className={styles.problemRegionWrapper}>
                              <div
                                className={styles.problemRegionBox}
                                style={{
                                  left: `${region.x - region.w / 2}%`,
                                  top: `${region.y - region.h / 2}%`,
                                  width: `${region.w}%`,
                                  height: `${region.h}%`,
                                  borderColor: boxColor,
                                  boxShadow: `0 0 18px ${boxColor}99, inset 0 0 28px ${boxColor}18`,
                                }}
                              >
                                {/* Corner crosshair marks */}
                                <span className={`${styles.regionCorner} ${styles.regionCornerTL}`} style={{ borderColor: boxColor }} />
                                <span className={`${styles.regionCorner} ${styles.regionCornerTR}`} style={{ borderColor: boxColor }} />
                                <span className={`${styles.regionCorner} ${styles.regionCornerBL}`} style={{ borderColor: boxColor }} />
                                <span className={`${styles.regionCorner} ${styles.regionCornerBR}`} style={{ borderColor: boxColor }} />
                                {/* Scan sweep line */}
                                <span className={styles.regionScanLine} style={{ background: `linear-gradient(180deg, transparent 0%, ${boxColor}55 50%, transparent 100%)` }} />
                                {/* Floating label badge */}
                                <div className={styles.problemRegionLabel} style={{ borderColor: boxColor, boxShadow: `0 0 10px ${boxColor}66` }}>
                                  <span className={styles.problemRegionLabelDot} style={{ background: boxColor, boxShadow: `0 0 6px ${boxColor}` }} />
                                  <div className={styles.problemRegionLabelText}>
                                    <span className={styles.problemRegionLabelMain} style={{ color: boxColor }}>{regionLabel}</span>
                                    <span className={styles.problemRegionLabelSub}>{regionSub}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                      </>
                    ) : (
                      <div className={styles.noOrganOverlay}>
                        <FaDna className={styles.noOrganIcon} />
                        <p className={styles.noOrganTitle}>Awaiting 3D Biometric Mapping</p>
                        <p className={styles.noOrganText}>
                          Upload a clinical PDF report to automatically generate a corresponding realistic 3D anatomical visualization.
                        </p>
                      </div>
                    )}
                  </div>
                  
                  {/* Multi-Organ 3D Gallery */}
                  {analysisData && organGallery.length > 0 && (
                    <div className={styles.organGalleryStrip}>
                      <div className={styles.organGalleryLabel}>
                        <FaDna className={styles.organGalleryLabelIcon} />
                        <span>Affected Organs — Click to load 3D view</span>
                      </div>
                      <div className={styles.organGalleryRow}>
                        {organGallery.map((item) => {
                          const ORGAN_COLORS = {
                            brain: '#9333ea', heart: '#ef4444', lungs: '#06b6d4',
                            liver: '#f97316', stomach: '#eab308', pancreas: '#f59e0b',
                            kidneys: '#6366f1', intestines: '#10b981'
                          };
                          const ORGAN_ICONS = {
                            brain: '🧠', heart: '🫀', lungs: '🫁',
                            liver: '🫁', stomach: '🫃', pancreas: '⚗️',
                            kidneys: '🫘', intestines: '🌀'
                          };
                          const color = ORGAN_COLORS[item.organ] || '#a78bfa';
                          const isActive = activeOrgan === item.organ;
                          const isPrimary = item.role === 'primary';
                          return (
                            <button
                              key={item.organ}
                              className={`${styles.organGalleryCard} ${isActive ? styles.organGalleryCardActive : ''}`}
                              style={{ '--organ-color': color }}
                              onClick={() => handleSelectOrgan(item.organ)}
                              title={item.note}
                            >
                              <span className={styles.organGalleryEmoji}>{ORGAN_ICONS[item.organ] || '🔬'}</span>
                              <span className={styles.organGalleryName}>{item.organ.toUpperCase()}</span>
                              <span className={`${styles.organGalleryRole} ${isPrimary ? styles.organGalleryRolePrimary : ''}`}>
                                {item.role}
                              </span>
                              {isActive && <span className={styles.organGalleryActiveDot} style={{ background: color, boxShadow: `0 0 6px ${color}` }} />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Canvas Controls — Reset button only */}
                  {analysisData && (
                    <div className={styles.visualizerControls}>
                      <div className={styles.controlRow}>
                        <span className={styles.controlLabel}>
                          Now viewing: <strong style={{ color: '#a78bfa' }}>{activeOrgan ? activeOrgan.toUpperCase() : '—'}</strong>
                        </span>
                        <button
                          className={styles.resetCamBtn}
                          onClick={() => {
                            setActiveOrgan(analysisData ? analysisData.organ : null);
                            setFocusedOrganDetail(null);
                          }}
                          style={{ marginLeft: 'auto' }}
                        >
                          <FaSync /> Reset to Primary
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className={styles.pdfFrame}>
                  <div className={styles.pdfContainer} ref={containerMergedRef}>
                    {selection === Selection.Dragging && (
                      <div
                        className={styles.pdfSelection}
                        style={{
                          transform: `translate(${startX}px, ${startY}px)`,
                          width: `${dx}px`,
                          height: `${dy}px`,
                        }}
                      />
                    )}
                    <Document
                      file={file}
                      onLoadSuccess={onDocumentLoadSuccess}
                    >
                      <Page 
                        pageNumber={pageNum} 
                        renderTextLayer={true} 
                        height={460}
                        renderAnnotationLayer={false}
                        customTextRenderer={({ str }) => {
                          if (!showProblemHighlights || !analysisData) return str;
                          const keywords = getProblemKeywords();
                          const hasMatch = keywords.some(kw =>
                            str.toLowerCase().includes(kw.toLowerCase())
                          );
                          if (!hasMatch) return str;
                          return `<mark style="background:transparent;outline:2px solid #ef4444;box-shadow:0 0 10px rgba(239,68,68,0.75),inset 0 0 6px rgba(239,68,68,0.15);border-radius:3px;padding:1px 2px;">${str}</mark>`;
                        }}
                      />
                    </Document>
                  </div>

                  {/* Problem highlight banner */}
                  {showProblemHighlights && analysisData && (
                    <div className={styles.pdfHighlightBanner}>
                      <span className={styles.pdfHighlightDot} />
                      <span>Problem areas marked — <strong>{getProblemKeywords().length} keywords</strong> tracked: abnormal indicators &amp; condition terms</span>
                    </div>
                  )}

                  <div className={styles.pdfControls}>
                    <p>Page {pageNum} of {numPages || 1}</p>
                    <button onClick={previousPage} disabled={pageNum <= 1}><FaChevronCircleLeft /></button>
                    <button onClick={nextPage} disabled={pageNum >= numPages}><FaChevronCircleRight /></button>
                    {analysisData && (
                      <button
                        className={`${styles.pdfHighlightBtn} ${showProblemHighlights ? styles.pdfHighlightBtnActive : ''}`}
                        onClick={() => setShowProblemHighlights(prev => !prev)}
                        title="Toggle red box markers on problematic report areas"
                      >
                        <span className={styles.pdfHighlightBtnDot} />
                        {showProblemHighlights ? 'Hide Red Boxes' : 'Show Problem Areas'}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: AI Telemetry & Insights Dashboard */}
        <div className={styles.rightCol}>
          <div className={styles.insightsCard}>
            <h3 className={styles.cardTitle}>AI Clinical Telemetry</h3>

            {!analysisData ? (
              <div className={styles.noDataOverlay}>
                <FaDna className={styles.noDataIcon} />
                <p className={styles.noDataTitle}>Awaiting Diagnostic Telemetry</p>
                <p className={styles.noDataText}>Deploy a medical report or load a preset above to initialize biometric rendering analysis.</p>
              </div>
            ) : focusedOrganDetail ? (
              // Focus on generic organ detail if custom organ clicked
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 16 }}>
                <div className={styles.insightsHeader}>
                  <div className={styles.conditionInfo}>
                    <h4 className={styles.conditionTitle}>{focusedOrganDetail.name}</h4>
                    <p className={styles.conditionOrgan}>Auxiliary Telemetry Node</p>
                  </div>
                  <span className={`${styles.severityBadge} ${styles['severity-mild']}`}>Stable</span>
                </div>
                <p className={styles.summaryText}>{focusedOrganDetail.description}</p>
                <button 
                  className={styles.resetCamBtn} 
                  style={{ alignSelf: 'flex-start', marginTop: 12 }}
                  onClick={() => setFocusedOrganDetail(null)}
                >
                  <FaSync /> Return to Report Diagnostics
                </button>
              </div>
            ) : (
              // Standard report analysis telemetry insights
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 16 }}>
                <div className={styles.insightsHeader}>
                  <div className={styles.conditionInfo}>
                    <h4 className={styles.conditionTitle}>{analysisData.condition}</h4>
                    <p className={styles.conditionOrgan}>Primary Affected Organ: {analysisData.organ}</p>
                  </div>
                  <span className={`${styles.severityBadge} ${styles['severity-' + analysisData.severity]}`}>
                    {analysisData.severity}
                  </span>
                </div>

                <div className={styles.insightsMainRow}>
                  {/* Circular Score Gauge */}
                  <div className={styles.scoreDialContainer}>
                    <svg className={styles.scoreSvg} viewBox="0 0 100 100">
                      <circle className={styles.scoreCircleBg} cx="50" cy="50" r="40" />
                      <circle 
                        className={styles.scoreCircleVal} 
                        cx="50" 
                        cy="50" 
                        r="40" 
                        stroke={analysisData.severity === 'severe' ? '#ef4444' : analysisData.severity === 'moderate' ? '#fbbf24' : '#22c55e'}
                        strokeDasharray="251.2"
                        strokeDashoffset={251.2 - (251.2 * analysisData.healthScore) / 100}
                      />
                    </svg>
                    <div className={styles.scoreTextWrapper}>
                      <span className={styles.scoreVal}>{analysisData.healthScore}</span>
                      <span className={styles.scoreLabel}>Health</span>
                    </div>
                  </div>

                  {/* Telemetry Stats */}
                  <div className={styles.telemetryStats}>
                    <div className={styles.statRow}>
                      <span className={styles.statLabel}>Risk Vector:</span>
                      <span className={styles.statVal} style={{ color: analysisData.riskLevel === 'high' ? '#ef4444' : '#eab308' }}>
                        {analysisData.riskLevel.toUpperCase()}
                      </span>
                    </div>
                    <div className={styles.statRow}>
                      <span className={styles.statLabel}>System Focus:</span>
                      <span className={styles.statVal}>{analysisData.organ.toUpperCase()}</span>
                    </div>
                    <div className={styles.statRow}>
                      <span className={styles.statLabel}>Database:</span>
                      <span className={styles.statVal}>MedSync AI Core</span>
                    </div>
                  </div>
                </div>

                <p className={styles.sectionHeader}><FaBookMedical /> Dr. Octo Summary ({selectedLang})</p>
                <p className={styles.summaryText}>{getDisplaySummary()}</p>
                
                <p className={styles.sectionHeader}><FaBrain /> Medical Explanation</p>
                <p style={{ margin: 0, fontSize: '0.82rem', color: '#94a3b8', lineHeight: 1.5 }}>
                  {getDisplayExplanation()}
                </p>

                {/* Abnormal Values Table */}
                {analysisData.indicators && analysisData.indicators.length > 0 && (
                  <>
                    <p className={styles.sectionHeader}><FaHeartbeat /> Biometric Indicators</p>
                    <div className={styles.markersTableWrapper}>
                      <table className={styles.markersTable}>
                        <thead>
                          <tr>
                            <th>Marker</th>
                            <th>Value</th>
                            <th>Reference</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {analysisData.indicators.map((ind, i) => (
                            <tr key={i}>
                              <td>{ind.name}</td>
                              <td className={ind.status === 'high' ? styles.markerHigh : ind.status === 'low' ? styles.markerLow : ''}>
                                {ind.value}
                              </td>
                              <td>{ind.normal}</td>
                              <td>
                                <span className={styles.statusIndicator}>
                                  {ind.status === 'high' ? '▲ High' : ind.status === 'low' ? '▼ Low' : '✓ Normal'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

                {/* Progression Timeline */}
                {analysisData.timelineData && analysisData.timelineData.length > 0 && (
                  <>
                    <p className={styles.sectionHeader}><FaDna /> Disease Progression Timeline</p>
                    <div className={styles.timeline}>
                      {analysisData.timelineData.map((t, i) => (
                        <div className={styles.timelineItem} key={i}>
                          <span className={`${styles.timelineDot} ${t.date === 'Current' ? styles.timelineDotActive : ''}`} />
                          <div className={styles.timelineContent}>
                            <span className={styles.timelineDate}>{t.date}</span>
                            <span className={styles.timelineScore}>Telemetry Score: {t.score}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* Treatment & Medicine Suggestions */}
                {analysisData.treatments && analysisData.treatments.length > 0 && (
                  <>
                    <p className={styles.sectionHeader}><FaPills /> Suggested Treatment Plan</p>
                    <div className={styles.treatmentGrid}>
                      {analysisData.treatments.map((t, i) => (
                        <div className={styles.treatmentCard} key={i}>
                          <div className={styles.treatmentCardHeader}>
                            <FaCapsules className={styles.treatmentIcon} />
                            <div className={styles.treatmentNameBlock}>
                              <span className={styles.treatmentName}>{t.name}</span>
                              <span className={styles.treatmentType}>{t.type}</span>
                            </div>
                          </div>
                          <p className={styles.treatmentDosage}><strong>Dosage:</strong> {t.dosage}</p>
                          <p className={styles.treatmentPurpose}>{t.purpose}</p>
                        </div>
                      ))}
                    </div>
                    <p className={styles.treatmentDisclaimer}>
                      ⚠ Treatment suggestions are for informational purposes only. Always consult a licensed physician before starting, stopping, or changing any medication.
                    </p>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* --- Bottom Section: Ask Dr. Octo Chatbot --- */}
      <div className={styles.bottomSection}>
        <div className={styles.chatbotCard}>
          <div className={styles.chatHeader}>
            <div className={styles.chatHeaderTitle}>
              <span className={styles.chatPulse} />
              <div className={styles.chatHeaderInfo}>
                <h4>Ask Dr. Octo AI</h4>
                <p>Interactive Diagnostics Telemetry Assistant</p>
              </div>
            </div>

            <div className={styles.chatControls}>
              {/* TTS Read Aloud Toggle */}
              <button 
                className={`${styles.speechToggleBtn} ${speechEnabled ? styles.speechToggleBtnActive : ''}`}
                onClick={toggleSpeech}
                title="Toggle Voice Output (Speech Synthesis)"
              >
                {speechEnabled ? <FaVolumeUp /> : <FaVolumeMute />}
              </button>

              {/* Multilingual Selector */}
              <div className={styles.translationSelectWrapper}>
                <FaGlobe className={styles.translateIcon} />
                <select 
                  className={styles.langDropdown}
                  value={selectedLang} 
                  onChange={(e) => {
                    const l = e.target.value;
                    setSelectedLang(l);
                    // Also read aloud notification in selected language
                    if (speechEnabled) {
                      setTimeout(() => speakText(`Language set to ${l}`), 100);
                    }
                  }}
                >
                  {["English", "Spanish", "French", "German", "Hindi", "Japanese"].map(lang => (
                    <option key={lang} value={lang}>{lang}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Chat Messages */}
          <div className={styles.chatOutputWrapper}>
            {chatMessages.map((msg, index) => (
              <div 
                key={index} 
                className={`${styles.chatMessage} ${msg.sender === 'user' ? styles.messageUser : styles.messageOcto}`}
              >
                <span className={styles.messageLabel}>
                  {msg.sender === 'user' ? 'Patient' : 'Dr. Octo AI'}
                </span>
                {msg.crop && (
                  <img src={msg.crop} alt="Crop Region" className={styles.messageCropPreview} />
                )}
                <div 
                  className={`${styles.messageBubble} ${msg.sender === 'user' ? styles.bubbleUser : styles.bubbleOcto}`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {chatLoading && (
              <div className={styles.chatLoadingBubble}>
                <span>Dr. Octo is compiling telemetry</span>
                <span className={styles.dotPulse}>
                  <span></span><span></span><span></span>
                </span>
              </div>
            )}
          </div>

          {/* Preset Suggested Questions chips */}
          {analysisData && analysisData.suggestedQuestions && (
            <div className={styles.suggestedQuestions}>
              {analysisData.suggestedQuestions.map((q, i) => (
                <button 
                  key={i} 
                  className={styles.questionChip}
                  onClick={() => {
                    setQuestion(q);
                    speakText(`Suggested query: ${q}`);
                  }}
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Chat Input form */}
          <form className={styles.chatFooter} onSubmit={handleAsk}>
            {/* Cropped Area thumbnail preview */}
            {askImg && (
              <div style={{ position: 'relative', display: 'inline-block', marginRight: 10 }}>
                <img src={askImg} alt="Crop Preview" style={{ width: 44, height: 44, borderRadius: 6, border: '1px solid var(--accent-cyan)' }} />
                <button 
                  type="button" 
                  style={{ position: 'absolute', top: -6, right: -6, width: 16, height: 16, borderRadius: '50%', background: '#ef4444', border: 'none', color: '#fff', fontSize: 10, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  onClick={() => {
                    setAskImg(null);
                  }}
                >
                  ✕
                </button>
              </div>
            )}

            <div className={styles.inputWrapper}>
              <TextareaAutosize
                className={styles.chatInput}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleAsk();
                  }
                }}
                placeholder={askImg ? "Ask Dr. Octo about the selected crop area..." : "Ask Dr. Octo a question about your report..."}
              />
              {/* Voice recognition input button */}
              <button 
                type="button" 
                className={`${styles.micBtn} ${isListening ? styles.micBtnListening : ''}`}
                onClick={toggleListening}
                title="Speak question (Speech Recognition)"
              >
                <FaMicrophone />
              </button>
            </div>

            <button 
              type="submit" 
              className={styles.sendBtn}
              disabled={question.trim() === "" || chatLoading}
            >
              <span>Ask AI</span> <FaArrowRight />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default UploadReport;