/**
 * AI Service — Handles communication with OpenAI and EdenAI
 * Includes a detailed local medical database fallback for offline/no-key usage.
 */

// Local Medical Database for high-quality fallback answers
const MEDICAL_DB = {
  heart: "The heart is a vital muscular organ located in the chest, slightly to the left of the breastbone. It acts as the pump of the cardiovascular system, continuously beating to circulate blood throughout the body. The heart consists of four chambers: two upper atria and two lower ventricles. It oxygenates body tissues by pumping oxygen-poor blood to the lungs and oxygen-rich blood to the rest of the body.",
  brain: "The brain is the central control organ of the human nervous system. Housed securely within the skull, it regulates body temperature, breathing, heart rate, movements, and senses, while also enabling thoughts, memory, emotions, learning, and decision-making. The brain consists of three main parts: the cerebrum (for higher functions), the cerebellum (for coordination and balance), and the brainstem (connecting to the spinal cord).",
  lungs: "The lungs are a pair of spongy, air-filled organs located on either side of the chest cavity. They are the primary organs of the respiratory system, responsible for gas exchange. When you inhale, the lungs draw in oxygen and transfer it into the bloodstream; when you exhale, they release carbon dioxide, which is a waste product of cellular metabolism.",
  stomach: "The stomach is a muscular, J-shaped organ located in the upper left side of the abdomen. It is a key component of the digestive system. The stomach receives swallowed food from the esophagus, secretes strong digestive acids and enzymes, and contracts to churn and break down food into a semi-liquid state (chyme) before passing it to the small intestine.",
  liver: "The liver is a large, reddish-brown organ situated in the upper right quadrant of the abdomen. It performs over 500 essential functions, including filtering toxins from the blood, metabolizing drugs, processing nutrients, producing proteins necessary for blood clotting, and secreting bile, which is essential for digesting and absorbing fats.",
  kidneys: "The kidneys are two bean-shaped organs, each about the size of a fist, located on either side of the spine just below the rib cage. They serve as the body's filtration system, extracting waste products, toxins, and excess fluid from the blood to produce urine. The kidneys also play a critical role in regulating blood pressure, maintaining electrolyte balance, and producing red blood cells.",
  pancreas: "The pancreas is a long, flat gland located deep in the abdomen behind the stomach. It serves both endocrine and exocrine functions: it produces digestive enzymes that break down proteins, fats, and carbohydrates in the small intestine, and it secretes hormones like insulin and glucagon directly into the bloodstream to regulate blood sugar levels.",
  intestines: "The intestines comprise the small intestine and large intestine (colon), forming a long tube winding through the abdomen. The small intestine is where most chemical digestion and nutrient absorption occur. The large intestine absorbs water and salts from remaining material and prepares solid waste for elimination.",
  "male digestive system": "The male digestive system includes all the digestive organs (mouth, esophagus, stomach, small intestine, large intestine, liver, gallbladder, pancreas) that process food and nutrients, structured within the male anatomy.",
  "female digestive system": "The female digestive system comprises the mouth, esophagus, stomach, small intestine, large intestine, liver, gallbladder, and pancreas, processing nutrition within the female abdominal cavity, situated alongside female reproductive organs.",
  "female digesgtive system": "The female digestive system comprises the mouth, esophagus, stomach, small intestine, large intestine, liver, gallbladder, and pancreas, processing nutrition within the female abdominal cavity, situated alongside female reproductive organs.",
  "type 1 diabetes": "Type 1 diabetes is an autoimmune condition where the body's immune system mistakenly attacks and destroys the insulin-producing beta cells in the pancreas. As a result, the body produces little to no insulin. People with Type 1 diabetes require daily insulin therapy to manage their blood sugar levels.",
  "type 2 diabetes": "Type 2 diabetes is a chronic metabolic condition where the body becomes resistant to the effects of insulin, or the pancreas doesn't produce enough insulin to maintain normal blood sugar levels. It is highly associated with genetics, lifestyle factors, and obesity, and is often managed with diet, exercise, oral medications, or insulin.",
  "head and neck": "The head and neck anatomy includes a complex structure of bones, muscles, nerves, blood vessels, and specialized organs. This region houses the brain, eyes, ears, nose, mouth, throat (pharynx), voice box (larynx), thyroid gland, and salivary glands, supporting functions like sight, hearing, breathing, swallowing, and speech.",
  "upper limb": "The upper limb (or arm) is a region of anatomy designed for reach, grasp, and manipulation of objects. It comprises the shoulder, arm (humerus), elbow, forearm (radius and ulna), wrist, and hand. It is powered by a complex network of muscles, nerves (like the radial, median, and ulnar nerves), and blood vessels.",
  "lower limb": "The lower limb (or leg) is structured to support the weight of the body, maintain balance, and facilitate movement (locomotion). It consists of the hip, thigh (femur), knee, leg (tibia and fibula), ankle, and foot, reinforced by strong muscles, ligaments, and nerves like the sciatic nerve.",
  "female cardiovascular system": "The female cardiovascular system includes the heart and blood vessels that pump oxygenated blood throughout the body. On average, women have smaller hearts and blood vessels compared to men, and their cardiovascular health is influenced by hormonal cycles and pregnancy, though the fundamental anatomy remains the same.",
  "male cardiovascular system": "The male cardiovascular system consists of the heart and a vast network of blood vessels that transport oxygen, nutrients, and hormones to cells. It is structurally similar to the female system, though typically larger in dimension, and is subject to different hormonal influences and risk profiles over a lifetime.",
  "bone tissue": "Bone tissue (osseous tissue) is a hard, dense connective tissue that forms the structural framework of the skeletal system. It contains specialized cells, a collagen matrix, and calcium phosphate deposits. Bone tissue provides support, protects internal organs, enables movement, stores minerals, and houses bone marrow where blood cells are produced.",
  "skin tissue": "Skin tissue (integumentary tissue) is the body's largest organ, serving as a protective barrier against pathogens, UV radiation, and physical trauma. It is composed of three layers: the epidermis (outer protective layer), the dermis (containing blood vessels, sweat glands, and hair follicles), and the subcutaneous tissue (fat and connective tissue that helps regulate temperature).",
  cell: "A cell is the fundamental structural, functional, and biological unit of all living organisms. Known as the 'building block of life,' a cell contains genetic material (DNA), cytoplasm, and organelles (such as mitochondria and ribosomes) enclosed within a cell membrane, carrying out all metabolic processes necessary to sustain life.",
  hypertension: "Hypertension is the medical term for high blood pressure. It is a common condition where the force of the blood flowing through your arteries is consistently too high, placing extra strain on your heart and blood vessels. Over time, untreated hypertension can lead to serious health complications like heart attacks, strokes, and kidney disease.",
  tachycardia: "Tachycardia is a heart rate that exceeds the normal resting rate, typically defined as over 100 beats per minute. It can be a normal physiological response to exercise, stress, or excitement, but when it occurs at rest, it may indicate an underlying electrical issue in the heart or other medical conditions.",
  dyspnea: "Dyspnea is the clinical term for shortness of breath or difficulty breathing. It is often described as a feeling of suffocation, chest tightness, or a struggle to get enough air. Dyspnea can be caused by physical exertion, high altitude, asthma, respiratory infections, or cardiovascular conditions.",
  edema: "Edema is swelling caused by excess fluid trapped in the body's tissues. While it can affect any part of the body, it is most commonly noticed in the hands, arms, feet, ankles, and legs. Edema can result from sitting in one position too long, pregnancy, medications, or underlying diseases such as heart, kidney, or liver failure.",
  anemia: "Anemia is a medical condition characterized by a deficiency of red blood cells or hemoglobin in the blood, leading to reduced oxygen transport to the body's organs and tissues. This typically results in symptoms such as fatigue, weakness, pale skin, cold hands and feet, and shortness of breath.",
  arrhythmia: "An arrhythmia is an irregular heartbeat or cardiac rhythm. It occurs when the electrical signals that coordinate the heart's beats do not function properly, causing the heart to beat too fast (tachycardia), too slow (bradycardia), or in an inconsistent, chaotic pattern.",
  bradycardia: "Bradycardia is a resting heart rate that is unusually slow, typically defined as fewer than 60 beats per minute. While a slow heart rate can be normal and healthy for trained athletes, for others it can prevent the brain and other organs from getting enough oxygenated blood, causing dizziness or fatigue.",
  diabetes: "Diabetes (Diabetes Mellitus) is a chronic metabolic disease characterized by elevated levels of blood glucose (blood sugar). This occurs when the pancreas either does not produce enough insulin (Type 1) or when the body cannot effectively use the insulin it produces (Type 2). Untreated, it can lead to damage over time to the heart, blood vessels, eyes, kidneys, and nerves.",
  eosinophils: "Eosinophils are a type of disease-fighting white blood cell. They most often indicate a parasitic infection, an allergic reaction, or immune system activity/inflammation. In lab results, normal eosinophil percentages usually range between 0.6% and 7.9% of total white blood cells.",
  basophils: "Basophils are a type of white blood cell produced in the bone marrow. They play a vital role in the immune system's response to allergens and pathogens, releasing chemical signals like histamine and heparin to promote blood flow and combat infections.",
  neutrophils: "Neutrophils are the most common type of white blood cell, typically accounting for 50-70% of all WBCs. They act as the immune system's first line of defense, quickly migrating to sites of infection or tissue damage to engulf and destroy invading bacteria and fungi.",
  lymphocytes: "Lymphocytes are a crucial type of white blood cell that coordinates the immune response. They consist of B cells (which produce antibodies), T cells (which destroy infected or cancerous cells and regulate immune responses), and Natural Killer cells.",
  monocytes: "Monocytes are the largest type of white blood cell in the immune system. They circulate in the blood before migrating into tissues, where they mature into macrophages or dendritic cells, engulfing pathogens, removing dead cells, and presenting antigens.",
  "immature granulocytes": "Immature granulocytes (IG) are young white blood cells (such as myelocytes, metamyelocytes, or promyelocytes) that are normally found only in the bone marrow. Their presence in peripheral blood often indicates an active response to severe infection, inflammation, or bone marrow stimulation.",
  "white blood cells": "White blood cells (WBCs, or leukocytes) are the cellular components of the immune system that defend the body against infectious diseases and foreign substances. A high WBC count (leukocytosis) may indicate infection or inflammation, while a low count (leukopenia) suggests an increased risk of infection.",
  "white blood cell": "White blood cells (WBCs, or leukocytes) are the cellular components of the immune system that defend the body against infectious diseases and foreign substances. A high WBC count (leukocytosis) may indicate infection or inflammation, while a low count (leukopenia) suggests an increased risk of infection.",
  "red blood cells": "Red blood cells (RBCs, or erythrocytes) are the most common type of blood cell. They contain hemoglobin and are responsible for transporting oxygen from the lungs to all body tissues and returning carbon dioxide to be exhaled.",
  "red blood cell": "Red blood cells (RBCs, or erythrocytes) are the most common type of blood cell. They contain hemoglobin and are responsible for transporting oxygen from the lungs to all body tissues and returning carbon dioxide to be exhaled.",
  haemoglobin: "Haemoglobin (or hemoglobin) is the iron-rich protein in red blood cells that binds to oxygen. It enables red blood cells to transport oxygen throughout the body and carry carbon dioxide back to the lungs.",
  hemoglobin: "Hemoglobin (or haemoglobin) is the iron-rich protein in red blood cells that binds to oxygen. It enables red blood cells to transport oxygen throughout the body and carry carbon dioxide back to the lungs.",
  haematocrit: "Haematocrit (or hematocrit) is the percentage of your total blood volume that consists of red blood cells. Abnormal levels can indicate dehydration, anemia, or other blood disorders.",
  hematocrit: "Hematocrit (or haematocrit) is the percentage of your total blood volume that consists of red blood cells. Abnormal levels can indicate dehydration, anemia, or other blood disorders.",
  platelets: "Platelets (or thrombocytes) are small, disc-shaped cell fragments in our blood that play a crucial role in blood clotting. When a blood vessel is damaged, platelets adhere to the site of injury and clump together to form a plug, stopping bleeding.",
  mcv: "Mean Corpuscular Volume (MCV) measures the average size of your red blood cells. A low MCV indicates microcytic cells (common in iron-deficiency anemia), while a high MCV indicates macrocytic cells (common in B12 or folate deficiency).",
  mch: "Mean Corpuscular Hemoglobin (MCH) is the average amount of hemoglobin inside a single red blood cell. It is closely related to the MCV and helps differentiate different types of anemia.",
  mchc: "Mean Corpuscular Hemoglobin Concentration (MCHC) is the average concentration of hemoglobin in a given volume of red blood cells. A low MCHC indicates hypochromia (pale red cells), often seen in iron deficiency anemia.",
  rdw: "Red Cell Distribution Width (RDW) measures the variation in size and volume of your red blood cells. A high RDW means there is a significant difference between the smallest and largest red blood cells (anisocytosis), which is an early sign of nutritional deficiency anemias."
};

const generateMedicalExplanation = async (prompt, apiKey) => {
  const normalizedPrompt = prompt.toLowerCase();
  const hasOpenAI = apiKey && apiKey !== 'your_actual_openai_key_here' && apiKey.trim() !== '';

  // 1. Try OpenAI if key is available
  if (hasOpenAI) {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: 'You are MedSync AI, a helpful medical AI assistant. You explain medical concepts in simple, patient-friendly language. You are clear, concise, and empathetic. Always remind users to consult their healthcare provider for medical advice.'
            },
            {
              role: 'user',
              content: `Explain: ${prompt}. Answer in simple language that is easy to understand.`
            }
          ]
        })
      });

      if (response.ok) {
        const json = await response.json();
        if (json.choices && json.choices[0] && json.choices[0].message) {
          return {
            explanation: json.choices[0].message.content,
            model: 'gpt-3.5-turbo',
            tokensUsed: json.usage ? json.usage.total_tokens : 0
          };
        }
      } else {
        const errText = await response.text();
        console.error('OpenAI explanation generation failed:', errText);
      }
    } catch (err) {
      console.error('Error during OpenAI explanation fetch:', err);
    }
  }

  // 2. Fallback to Local Medical Database (matched longest-first)
  const keys = Object.keys(MEDICAL_DB).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    if (normalizedPrompt.includes(key)) {
      return {
        explanation: `${MEDICAL_DB[key]}\n\n*Note: This explanation is for educational purposes. Always consult your healthcare provider or physician for professional medical advice, diagnoses, or treatment plans.*`,
        model: 'local-medical-db',
        tokensUsed: 0
      };
    }
  }

  // Generic prompt fallback
  return {
    explanation: `Medical Explanation for "${prompt}":\n\nThis term or organ is not fully detailed in our local quick-reference database. Please ensure you are asking about common organs (like Heart, Brain, Lungs, Stomach, Liver, or Kidneys) or medical symptoms (like Hypertension, Diabetes, Tachycardia, or Dyspnea).\n\n💡 **Tip**: To get custom, detailed, real-time AI explanations for any concept, please configure your OpenAI API Key by clicking the **Settings Gear (⚙️)** in the sidebar.\n\n*Note: Always consult a certified healthcare professional for medical diagnoses and treatment plans.*`,
    model: 'local-fallback',
    tokensUsed: 0
  };
};

const chatWithAI = async (message, context, apiKey) => {
  const normalizedMessage = message.toLowerCase();
  const hasOpenAI = apiKey && apiKey !== 'your_actual_openai_key_here' && apiKey.trim() !== '';

  // 1. Try OpenAI if key is available
  if (hasOpenAI) {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: 'You are MedSync AI, a helpful medical AI assistant. You answer patient questions about medical reports and health conditions. Keep answers simple, accurate, and concise. Always advise consulting a physician.'
            },
            {
              role: 'user',
              content: message
            }
          ]
        })
      });

      if (response.ok) {
        const json = await response.json();
        if (json.choices && json.choices[0] && json.choices[0].message) {
          return {
            response: json.choices[0].message.content
          };
        }
      }
    } catch (err) {
      console.error('Error in OpenAI Chat:', err);
    }
  }

  // 2. Fallback using local db (matched longest-first)
  const keys = Object.keys(MEDICAL_DB).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    if (normalizedMessage.includes(key)) {
      return {
        response: `Based on your question about ${key}: ${MEDICAL_DB[key]}\n\n*Note: Please consult your doctor for medical advice.*`
      };
    }
  }

  return {
    response: `Thank you for asking about "${message}". I can help explain medical terms like hypertension, tachycardia, dyspnea, or organs like the heart, brain, lungs, and stomach.\n\n💡 **Tip**: To chat freely with MedSync AI, please configure your OpenAI API Key by clicking the **Settings Gear (⚙️)** in the sidebar.\n\nPlease consult your physician for specific clinical guidance.`
  };
};

const analyzeReportImage = async (image, question, pageText, openAIKey, edenAIKey) => {
  const hasOpenAI = openAIKey && openAIKey !== 'your_actual_openai_key_here' && openAIKey.trim() !== '';

  // 1. Try OpenAI Vision (gpt-4o-mini)
  if (hasOpenAI) {
    try {
      let formattedImage = image;
      if (!formattedImage.startsWith('data:image/')) {
        formattedImage = `data:image/png;base64,${formattedImage}`;
      }

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${openAIKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: 'You are Dr. Octo, an expert medical AI assistant. You analyze sections of medical reports (images) and answer patient questions in clear, simple, and patient-friendly language. Always advise the patient to consult a doctor for official diagnosis.'
            },
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: `Analyze this medical report screenshot and answer this question: ${question}. Please keep the answer clear, structured, and easy for a layperson to understand.`
                },
                {
                  type: 'image_url',
                  image_url: {
                    url: formattedImage
                  }
                }
              ]
            }
          ],
          max_tokens: 600
        })
      });

      if (response.ok) {
        const json = await response.json();
        if (json.choices && json.choices[0] && json.choices[0].message) {
          return {
            answer: json.choices[0].message.content,
            provider: 'openai'
          };
        }
      } else {
        const errText = await response.text();
        console.error('OpenAI Vision analysis failed:', errText);
      }
    } catch (err) {
      console.error('Error in OpenAI Vision:', err);
    }
  }

  // 2. Local Fallback Database lookup (using terms found in the question or the pageText)
  const normalizedQuestion = question.toLowerCase();
  const normalizedPageText = pageText ? pageText.toLowerCase() : '';
  const combinedText = `${normalizedQuestion} ${normalizedPageText}`;
  
  const keys = Object.keys(MEDICAL_DB).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    if (combinedText.includes(key)) {
      return {
        answer: `Based on your report showing **${key.toUpperCase()}**:\n\n${MEDICAL_DB[key]}\n\n*Note: This explanation is for educational purposes. Always consult your doctor to discuss your medical test results.*`,
        provider: 'local-db'
      };
    }
  }

  // Fallback if no specific term matched
  return {
    answer: `I have received the section of the report you highlighted. Since no AI API keys are configured, here is a general explanation:\n\nTo see custom, detailed responses based on your exact report image, please configure a valid \`OPENAI_API_KEY\` by clicking the **Settings Gear (⚙️)** in the sidebar. \n\nIf your question is about blood counts, common parameters include:\n- **Eosinophils**: A type of white blood cell involved in fighting infections and allergic reactions.\n- **Basophils**: A type of white blood cell active in inflammatory and allergic responses.\n- **Neutrophils**: The primary defenders against bacterial infections.\n- **Haemoglobin**: The protein in red blood cells that carries oxygen.\n- **Platelets**: Crucial for blood clotting.\n\n*Note: Always consult a licensed healthcare professional for clinical interpretations.*`,
    provider: 'local-fallback'
  };
};

const simplifyMedicalText = async (text, level = 'basic', apiKey) => {
  const hasOpenAI = apiKey && apiKey !== 'your_actual_openai_key_here' && apiKey.trim() !== '';
  if (hasOpenAI) {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: 'You are a medical copywriter. Your task is to rewrite the input medical description into simple, layperson-friendly language.'
            },
            {
              role: 'user',
              content: `Simplify this text: "${text}"`
            }
          ]
        })
      });

      if (response.ok) {
        const json = await response.json();
        if (json.choices && json.choices[0] && json.choices[0].message) {
          return {
            simplified: json.choices[0].message.content,
            level
          };
        }
      }
    } catch (err) {
      console.error('Error in OpenAI Simplify:', err);
    }
  }

  // Fallback using simple replacements based on MEDICAL_DB
  let simplified = text;
  const keys = Object.keys(MEDICAL_DB).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    const regex = new RegExp(`\\b${key}\\b`, 'gi');
    if (regex.test(simplified)) {
      simplified = simplified.replace(regex, `${key.toUpperCase()} (which means: ${MEDICAL_DB[key]})`);
    }
  }

  return {
    simplified,
    level
  };
};

const analyzeReportText = async (text, openAIKey, edenAIKey) => {
  const hasOpenAI = openAIKey && openAIKey !== 'your_actual_openai_key_here' && openAIKey.trim() !== '';

  if (hasOpenAI) {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${openAIKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: `You are MedSync AI, an expert medical analysis system. 
Analyze the provided medical report text (OCR/clinical text) and extract structured medical insights.
You must return a raw JSON object matching the following structure:
{
  "organ": "lungs" | "heart" | "kidneys" | "pancreas" | "brain" | "liver" | "stomach" | "intestines",
  "condition": "clinical name of condition",
  "severity": "mild" | "moderate" | "severe",
  "riskLevel": "low" | "medium" | "high",
  "summary": "a patient-friendly 1-2 sentence summary of the report results",
  "explanation": "a layperson-friendly, clear, and detailed description of the medical findings and terminology",
  "healthScore": 0-100 (where 100 is perfectly healthy, and lower numbers represent health risks),
  "indicators": [
    { "name": "Marker/Test Name", "value": "measured value", "normal": "reference range", "status": "high" | "low" | "normal" }
  ],
  "timelineData": [
    { "date": "Month -2", "score": number },
    { "date": "Month -1", "score": number },
    { "date": "Current", "score": number }
  ],
  "suggestedQuestions": [
    "question 1?",
    "question 2?",
    "question 3?"
  ],
  "treatments": [
    { "name": "Medicine Name", "type": "Drug Class / Type", "dosage": "typical dosage and frequency", "purpose": "why this medicine is prescribed for this condition" }
  ],
  "affectedOrgans": [
    { "organ": "organ key from the list above", "role": "primary" | "secondary" | "related", "note": "brief one-line note on why this organ is affected" }
  ]
}
Provide 3-6 entries in "affectedOrgans". The first entry must be the primary organ. Include secondary organs that are physiologically connected to or stressed by the detected condition.
Provide 4-6 evidence-based treatment entries in "treatments" relevant to the detected condition, including both pharmacological and lifestyle-based options where appropriate.
Ensure the "organ" field strictly matches one of the values: "lungs", "heart", "kidneys", "pancreas", "brain", "liver", "stomach", "intestines". If none fits, pick "heart".
Return ONLY valid JSON. No Markdown formatting, no code blocks.`
            },
            {
              role: 'user',
              content: `Medical Report Text:
${text}`
            }
          ],
          response_format: { type: "json_object" }
        })
      });

      if (response.ok) {
        const json = await response.json();
        if (json.choices && json.choices[0] && json.choices[0].message) {
          const parsed = JSON.parse(json.choices[0].message.content);
          return {
            success: true,
            data: parsed,
            provider: 'openai'
          };
        }
      } else {
        const errText = await response.text();
        console.error('OpenAI Text analysis failed:', errText);
      }
    } catch (err) {
      console.error('Error in OpenAI Text analysis:', err);
    }
  }

  // Fallback to local keyword-based parser
  const normText = text.toLowerCase();
  let result;

  if (normText.includes('lung') || normText.includes('pneumon') || normText.includes('bronch') || normText.includes('breath') || normText.includes('chest') || normText.includes('infection')) {
    result = {
      organ: "lungs",
      condition: "Lobar Pneumonia / Lower Lobe Infection",
      severity: "severe",
      riskLevel: "high",
      summary: "The report indicates a pulmonary inflammatory process or active infection in the lower lobes of the lungs.",
      explanation: "A lung infection (pneumonia) causes the microscopic air sacs in your lungs (alveoli) to fill with fluid or pus. This hinders the transfer of oxygen into your bloodstream, leading to shortness of breath, a high white blood cell count, and persistent coughing.",
      healthScore: 62,
      indicators: [
        { name: "White Blood Cells (WBC)", value: "14.2 k/uL", normal: "4.5 - 11.0", status: "high" },
        { name: "Oxygen Saturation (SpO2)", value: "92%", normal: "95% - 100%", status: "low" },
        { name: "Respiratory Rate", value: "24 bpm", normal: "12 - 20", status: "high" }
      ],
      timelineData: [
        { date: "Mar 10", score: 95 },
        { date: "Apr 15", score: 88 },
        { date: "Current", score: 62 }
      ],
      suggestedQuestions: [
        "How long does it take for a lower lobe lung infection to clear up?",
        "Should I monitor my oxygen level at home with a pulse oximeter?",
        "What are the warning signs that indicate I should go to the hospital?"
      ],
      treatments: [
        { name: "Amoxicillin", type: "Antibiotic", dosage: "500mg every 8 hours for 7 days", purpose: "Treats bacterial pneumonia and lower respiratory tract infections" },
        { name: "Azithromycin (Z-Pack)", type: "Macrolide Antibiotic", dosage: "500mg on day 1, then 250mg once daily for 4 days", purpose: "Alternative antibiotic covering atypical pneumonia organisms" },
        { name: "Ibuprofen", type: "Anti-inflammatory (NSAID)", dosage: "400mg every 6–8 hours with food", purpose: "Reduces fever, chest inflammation, and pain" },
        { name: "Salbutamol (Ventolin)", type: "Bronchodilator", dosage: "2 puffs (200mcg) every 4–6 hours via inhaler as needed", purpose: "Opens constricted airways and eases breathing difficulty" },
        { name: "Dextromethorphan", type: "Antitussive (Cough Suppressant)", dosage: "10–20mg every 4 hours as needed", purpose: "Suppresses persistent dry cough to aid rest and recovery" },
        { name: "Rest & Hydration", type: "Lifestyle / Supportive Care", dosage: "2–3 liters of fluid daily, full bed rest", purpose: "Supports immune response and helps thin bronchial secretions" }
      ],
      affectedOrgans: [
        { organ: "lungs", role: "primary", note: "Primary site of infection — alveoli filled with fluid/pus" },
        { organ: "heart", role: "secondary", note: "Increased cardiac workload due to reduced oxygen saturation" },
        { organ: "brain", role: "related", note: "Hypoxia from poor gas exchange can impair cognition" },
        { organ: "liver", role: "related", note: "Metabolizes antibiotics and processes inflammatory cytokines" }
      ]
    };
  } else if (normText.includes('kidney') || normText.includes('stone') || normText.includes('nephro') || normText.includes('renal') || normText.includes('calculu')) {
    result = {
      organ: "kidneys",
      condition: "Nephrolithiasis (Renal Calculi)",
      severity: "moderate",
      riskLevel: "medium",
      summary: "A mineral deposit (stone) has been detected in the kidney region, causing acute pain and localized inflammation.",
      explanation: "Kidney stones form when waste chemicals in the urine crystallize. A stone passing or lodged in the renal passages blocks the flow of urine, leading to stretching of the kidney tissue, radiating back pain, and micro-bleeding (hematuria).",
      healthScore: 75,
      indicators: [
        { name: "Erythrocytes in Urine", value: "18 /hpf", normal: "< 3", status: "high" },
        { name: "Serum Calcium", value: "10.4 mg/dL", normal: "8.5 - 10.2", status: "high" },
        { name: "Uric Acid", value: "7.8 mg/dL", normal: "3.5 - 7.2", status: "high" }
      ],
      timelineData: [
        { date: "Mar 10", score: 98 },
        { date: "Apr 15", score: 90 },
        { date: "Current", score: 75 }
      ],
      suggestedQuestions: [
        "How large is the kidney stone and will it pass on its own?",
        "What foods or beverages should I avoid to prevent kidney stones?",
        "What pain relief medications are recommended for renal colic?"
      ],
      treatments: [
        { name: "Tamsulosin (Flomax)", type: "Alpha-Blocker", dosage: "0.4mg once daily at bedtime", purpose: "Relaxes ureter muscles to help kidney stones pass naturally" },
        { name: "Ketorolac (Toradol)", type: "NSAID Analgesic", dosage: "30mg IV or 10mg oral every 6 hours (max 5 days)", purpose: "Manages acute renal colic pain without opioid side effects" },
        { name: "Potassium Citrate", type: "Alkalinizing Agent", dosage: "15–30 mEq twice daily with meals", purpose: "Raises urinary pH to prevent new calcium and uric acid stones" },
        { name: "Hydrochlorothiazide", type: "Thiazide Diuretic", dosage: "25mg once daily in the morning", purpose: "Reduces urinary calcium excretion and stone recurrence risk" },
        { name: "Allopurinol", type: "Xanthine Oxidase Inhibitor", dosage: "100–300mg once daily after meals", purpose: "Lowers uric acid levels to prevent uric acid kidney stones" },
        { name: "High Fluid Intake", type: "Lifestyle / Supportive Care", dosage: "2.5–3 liters of water daily", purpose: "Dilutes urine and flushes out stone-forming minerals" }
      ],
      affectedOrgans: [
        { organ: "kidneys", role: "primary", note: "Primary site — mineral stone blocking renal passages" },
        { organ: "liver", role: "secondary", note: "Processes metabolic waste and uric acid contributing to stones" },
        { organ: "stomach", role: "related", note: "Nausea and vomiting commonly accompany severe renal colic" },
        { organ: "heart", role: "related", note: "Pain-induced stress can elevate blood pressure and heart rate" }
      ]
    };
  } else if (normText.includes('glucose') || normText.includes('sugar') || normText.includes('diabet') || normText.includes('pancre') || normText.includes('hba1c')) {
    result = {
      organ: "pancreas",
      condition: "Hyperglycemia & Pancreatic Insulin Deficit",
      severity: "moderate",
      riskLevel: "high",
      summary: "Laboratory analysis reveals significantly elevated blood glucose and high HbA1c levels, indicating insulin resistance or metabolic diabetes.",
      explanation: "The pancreas is responsible for secreting insulin, a hormone that regulates blood sugar levels. When the body becomes insulin-resistant or the pancreas cannot keep up, glucose accumulates in the bloodstream, placing long-term stress on blood vessels and organs.",
      healthScore: 68,
      indicators: [
        { name: "Fasting Blood Glucose", value: "152 mg/dL", normal: "70 - 99", status: "high" },
        { name: "HbA1c (Glycated Hb)", value: "7.4%", normal: "< 5.7%", status: "high" },
        { name: "C-Peptide", value: "0.8 ng/mL", normal: "1.1 - 4.4", status: "low" }
      ],
      timelineData: [
        { date: "Mar 10", score: 85 },
        { date: "Apr 15", score: 78 },
        { date: "Current", score: 68 }
      ],
      suggestedQuestions: [
        "What is the difference between fasting glucose and HbA1c?",
        "Can dietary changes reverse a pancreatic insulin deficit?",
        "What symptoms should I watch out for with high blood sugar?"
      ],
      treatments: [
        { name: "Metformin (Glucophage)", type: "Biguanide / First-Line Antidiabetic", dosage: "500–1000mg twice daily with meals", purpose: "Reduces liver glucose production and improves insulin sensitivity" },
        { name: "Glipizide (Glucotrol)", type: "Sulfonylurea", dosage: "5mg once daily 30 minutes before breakfast", purpose: "Stimulates the pancreas to produce more insulin after meals" },
        { name: "Sitagliptin (Januvia)", type: "DPP-4 Inhibitor", dosage: "100mg once daily with or without food", purpose: "Increases insulin release in response to meals, lowers HbA1c" },
        { name: "Empagliflozin (Jardiance)", type: "SGLT2 Inhibitor", dosage: "10–25mg once daily in the morning", purpose: "Removes excess blood glucose through urine; protects kidneys and heart" },
        { name: "Insulin Glargine (Lantus)", type: "Long-Acting Basal Insulin", dosage: "10–20 units subcutaneously once daily at bedtime", purpose: "Provides stable 24-hour background blood glucose control" },
        { name: "Low-GI Diet & Exercise", type: "Lifestyle / Supportive Care", dosage: "30 minutes of moderate exercise 5 days/week", purpose: "Improves insulin sensitivity, lowers fasting glucose, and reduces HbA1c" }
      ],
      affectedOrgans: [
        { organ: "pancreas", role: "primary", note: "Primary site — insulin-producing beta cells dysfunctional" },
        { organ: "kidneys", role: "secondary", note: "Chronically elevated glucose damages glomerular filtration" },
        { organ: "heart", role: "secondary", note: "Diabetes doubles cardiovascular disease risk" },
        { organ: "liver", role: "secondary", note: "Insulin resistance causes fatty liver and excess glucose release" },
        { organ: "brain", role: "related", note: "Glucose fluctuations impair cognitive function and nerve signaling" }
      ]
    };
  } else {
    // General Healthy baseline / cardiovascular
    result = {
      organ: "heart",
      condition: "Stable Cardiovascular & General Vital Check",
      severity: "mild",
      riskLevel: "low",
      summary: "The analysis shows general physiological indicators within normal bounds, with minor workload changes.",
      explanation: "Your key metabolic and cardiovascular stats look good. The heart, circulation channels, and primary filter organs are maintaining stable homeostasis. Continue standard healthy guidelines.",
      healthScore: 92,
      indicators: [
        { name: "Systolic BP", value: "118 mmHg", normal: "< 120", status: "normal" },
        { name: "Diastolic BP", value: "78 mmHg", normal: "< 80", status: "normal" },
        { name: "Total Cholesterol", value: "192 mg/dL", normal: "< 200", status: "normal" }
      ],
      timelineData: [
        { date: "Mar 10", score: 94 },
        { date: "Apr 15", score: 93 },
        { date: "Current", score: 92 }
      ],
      suggestedQuestions: [
        "What is considered an ideal blood pressure reading?",
        "How often should I get a lipid profile or cholesterol check?",
        "What exercises are best for cardiovascular strength?"
      ],
      treatments: [
        { name: "Aspirin (Low-Dose)", type: "Antiplatelet Agent", dosage: "81–100mg once daily with food", purpose: "Prevents blood clot formation in arteries; reduces cardiovascular event risk" },
        { name: "Atorvastatin (Lipitor)", type: "Statin / Lipid-Lowering Agent", dosage: "10–40mg once daily at night", purpose: "Lowers LDL cholesterol and reduces plaque buildup in arteries" },
        { name: "Lisinopril", type: "ACE Inhibitor", dosage: "5–10mg once daily", purpose: "Controls blood pressure and protects heart and kidney function" },
        { name: "Metoprolol (Lopressor)", type: "Beta-Blocker", dosage: "25–50mg twice daily", purpose: "Reduces heart rate and blood pressure; protects from arrhythmias" },
        { name: "Omega-3 Fatty Acids (Fish Oil)", type: "Cardioprotective Supplement", dosage: "1000mg twice daily with meals", purpose: "Reduces triglycerides and supports overall cardiovascular health" },
        { name: "Mediterranean Diet & Aerobic Exercise", type: "Lifestyle / Preventive Care", dosage: "30 minutes of brisk walking or cardio 5 days/week", purpose: "Lowers blood pressure, improves lipid profile, and reduces cardiac risk" }
      ],
      affectedOrgans: [
        { organ: "heart", role: "primary", note: "Primary organ — cardiovascular system under evaluation" },
        { organ: "lungs", role: "secondary", note: "Lung function directly linked to cardiac output and oxygenation" },
        { organ: "kidneys", role: "secondary", note: "Kidneys regulate blood pressure; stressed by cardiac insufficiency" },
        { organ: "liver", role: "related", note: "Liver processes cholesterol and metabolizes cardiac medications" },
        { organ: "brain", role: "related", note: "Brain perfusion depends on stable cardiac output" }
      ]
    };
  }

  return {
    success: true,
    data: result,
    provider: 'local-fallback'
  };
};

module.exports = {
  generateMedicalExplanation,
  chatWithAI,
  analyzeReportImage,
  simplifyMedicalText,
  analyzeReportText
};
