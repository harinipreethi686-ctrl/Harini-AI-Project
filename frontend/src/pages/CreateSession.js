import { useEffect, useState } from "react";
import styles from "../styles/CreateSession.module.css"
import NoteCard from "../components/NoteCard"
import TextareaAutosize from 'react-textarea-autosize';
import ExplainCard from "../components/ExplainCard";
import DiagramCard from "../components/DiagramCard";
import api from "../services/api";

const CreateSession = () => {
    const [noteArray, setNoteArray] = useState([])
    const createNote = () => {
        setNoteArray([...noteArray, <NoteCard key={noteArray.length} />]);
    }
    const [explainPrompt, setExplainPrompt] = useState("")
    const [generateLabel, setGenerateLabel] = useState("Generate")

    const createExplanation = () => {
        setGenerateLabel("Loading...")
        if (explainPrompt.trim() !== "") {
            api.explain(explainPrompt)
                .then(function (response) {
                    console.log(response);
                    const explanationText = response.data.data.explanation;
                    setGenerateLabel("Generate");
                    setNoteArray([...noteArray, <ExplainCard key={noteArray.length} prompt={explainPrompt} content={explanationText}/>]);
                    setExplainPrompt("");
                })
                .catch(function (error) {
                    console.error("AI Explanation Error:", error);
                    setGenerateLabel("Generate");
                    setNoteArray([...noteArray, <ExplainCard key={noteArray.length} prompt={explainPrompt} content="Failed to generate explanation. Please ensure the backend server is running and try again."/>]);
                });
        } else {
            setGenerateLabel("Generate");
        }
    }

    let models = ["Brain", "Stomach", "Lungs", "Heart", "Male Digestive System", "Female Digestive System", "Type 1 Diabetes", "Type 2 Diabetes", "Head and Neck", "Upper Limb", "Lower Limb", "Female Cardiovascular System", "Male Cardiovascular System", "Bone Tissue", "Skin Tissue", "Cell"]
    const [selectedModel, setSelectedModel] = useState("Brain")
    
    const createDiagram = () => {
        setNoteArray([...noteArray, <DiagramCard modelType={selectedModel} key={noteArray.length} />]);

    }

    const currentDate = new Date();

    const day = currentDate.getDate();
    const month = currentDate.getMonth() + 1;
    const year = currentDate.getFullYear();

    const formattedDay = day < 10 ? '0' + day : day;
    const formattedMonth = month < 10 ? '0' + month : month;

    const formattedDate = `${formattedDay}/${formattedMonth}/${year}`;
    
    return (
        <div className={styles.main}>
            <div className={styles.toolbar}>
                <div className={styles.header}>
                    <h2>Toolbox</h2>
                </div>
                <div className={styles.toolbarContent}>
                    <button onClick={() => createNote()}>Add Note</button>
                    <div className={styles.toolCard}>
                        <h4>Generate Explanation</h4>
                        <p>What would you like to explain?</p>
                        <TextareaAutosize
                            id="textbox"
                            className={styles.explainInput}
                            value={explainPrompt}
                            onChange={(e) => setExplainPrompt(e.target.value)}
                            placeholder="Enter your prompt" />
                        <button onClick={() => createExplanation()}>{generateLabel}</button>
                    </div>
                    <div className={styles.toolCard}>
                        <h4>Create Visual Diagram</h4>
                        <p>What diagram would you like to add?</p>
                        <select className={styles.selectModel} value={selectedModel} onChange={(e) => setSelectedModel(e.target.value)}>
                            {models.map((m, i) => (
                                <option value={m} key={i}>{m}</option>

                            ))}
                        </select>
                        <button onClick={() => createDiagram()}>Create</button>
                    </div>

                </div>
            </div>
            <div className={styles.content}>
                <h4>Create new session</h4>
                <h1>{formattedDate} Session</h1>
                {(noteArray.length > 0) ?
                    noteArray.map((element) => (
                        element
                    ))
                    : <div><p>Start by adding a note or something from the toolbox!</p>
                        <button className={styles.actionButton} onClick={() => createNote()}>Add Note</button></div>}
                        </div>
        </div>
    );
}

export default CreateSession;