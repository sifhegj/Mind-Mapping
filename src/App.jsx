import React, { useEffect, useRef, useState } from "react";
import "./App.css";

const NODE_WIDTH = 180;
const NODE_HEIGHT = 62;

const INITIAL_NODE = {
    id: 1,
    parentId: null,
    text: "My Mind Map",
    x: 700,
    y: 400,
    color: "#6366f1"
};

const COLORS = [
    "#6366f1",
    "#8b5cf6",
    "#ec4899",
    "#f97316",
    "#14b8a6",
    "#0ea5e9",
    "#22c55e"
];

function App() {
    const [nodes, setNodes] = useState(() => {
        try {
            const saved = localStorage.getItem("mindflow-map");

            if (saved) {
                return JSON.parse(saved);
            }
        } catch (error) {
            console.log("Unable to load saved map");
        }

        return [INITIAL_NODE];
    });

    const [selectedNode, setSelectedNode] = useState(1);

    const [editingNode, setEditingNode] = useState(null);

    const [editText, setEditText] = useState("");

    const [zoom, setZoom] = useState(1);

    const dragData = useRef(null);

    /* --------------------------------
       SAVE DATA
    -------------------------------- */

    useEffect(() => {
        localStorage.setItem(
            "mindflow-map",
            JSON.stringify(nodes)
        );
    }, [nodes]);

    /* --------------------------------
       FIND NODE
    -------------------------------- */

    const getNode = (id) => {
        return nodes.find((node) => node.id === id);
    };

    /* --------------------------------
       ADD NODE
    -------------------------------- */

    const addNode = () => {
        const parent = getNode(selectedNode);

        if (!parent) {
            alert("Please select a node first.");
            return;
        }

        const children = nodes.filter(
            (node) => node.parentId === parent.id
        );

        const childIndex = children.length;

        const angleStep =
            (Math.PI * 2) / Math.max(children.length + 1, 3);

        const angle =
            -Math.PI / 2 + childIndex * angleStep;

        const distance = 260;

        const newNode = {
            id: Date.now(),
            parentId: parent.id,
            text: "New Idea",
            x:
                parent.x +
                Math.cos(angle) * distance,
            y:
                parent.y +
                Math.sin(angle) * distance,
            color:
                COLORS[
                    nodes.length % COLORS.length
                ]
        };

        setNodes((previous) => [
            ...previous,
            newNode
        ]);

        setSelectedNode(newNode.id);

        setEditingNode(newNode.id);

        setEditText("New Idea");
    };

    /* --------------------------------
       EDIT NODE
    -------------------------------- */

    const startEditing = (node) => {
        setSelectedNode(node.id);
        setEditingNode(node.id);
        setEditText(node.text);
    };

    const saveEdit = () => {
        if (!editingNode) {
            return;
        }

        const newText =
            editText.trim() || "Untitled Idea";

        setNodes((previous) =>
            previous.map((node) =>
                node.id === editingNode
                    ? {
                        ...node,
                        text: newText
                    }
                    : node
            )
        );

        setEditingNode(null);
        setEditText("");
    };

    const cancelEdit = () => {
        setEditingNode(null);
        setEditText("");
    };

    /* --------------------------------
       DELETE NODE
    -------------------------------- */

    const deleteNode = () => {
        if (!selectedNode) {
            alert("Please select a node first.");
            return;
        }

        if (selectedNode === 1) {
            alert(
                "The main node cannot be deleted."
            );
            return;
        }

        const idsToDelete = new Set();

        const collectChildren = (parentId) => {
            idsToDelete.add(parentId);

            nodes.forEach((node) => {
                if (
                    node.parentId === parentId
                ) {
                    collectChildren(node.id);
                }
            });
        };

        collectChildren(selectedNode);

        setNodes((previous) =>
            previous.filter(
                (node) =>
                    !idsToDelete.has(node.id)
            )
        );

        setSelectedNode(1);
    };

    /* --------------------------------
       RESET MAP
    -------------------------------- */

    const resetMap = () => {
        const confirmed = window.confirm(
            "Do you want to reset the complete mind map?"
        );

        if (!confirmed) {
            return;
        }

        localStorage.removeItem(
            "mindflow-map"
        );

        setNodes([INITIAL_NODE]);

        setSelectedNode(1);

        setEditingNode(null);

        setZoom(1);
    };

    /* --------------------------------
       ZOOM
    -------------------------------- */

    const zoomIn = () => {
        setZoom((value) =>
            Math.min(value + 0.1, 2)
        );
    };

    const zoomOut = () => {
        setZoom((value) =>
            Math.max(value - 0.1, 0.5)
        );
    };

    const resetZoom = () => {
        setZoom(1);
    };

    /* --------------------------------
       DRAG START
    -------------------------------- */

    const handleMouseDown = (
        event,
        node
    ) => {
        if (editingNode === node.id) {
            return;
        }

        event.stopPropagation();

        setSelectedNode(node.id);

        dragData.current = {
            id: node.id,

            startX: event.clientX,

            startY: event.clientY,

            originalX: node.x,

            originalY: node.y
        };

        document.addEventListener(
            "mousemove",
            handleMouseMove
        );

        document.addEventListener(
            "mouseup",
            handleMouseUp
        );
    };

    /* --------------------------------
       DRAG MOVE
    -------------------------------- */

    const handleMouseMove = (event) => {
        if (!dragData.current) {
            return;
        }

        const {
            id,
            startX,
            startY,
            originalX,
            originalY
        } = dragData.current;

        const deltaX =
            (event.clientX - startX) /
            zoom;

        const deltaY =
            (event.clientY - startY) /
            zoom;

        setNodes((previous) =>
            previous.map((node) =>
                node.id === id
                    ? {
                        ...node,
                        x:
                            originalX +
                            deltaX,
                        y:
                            originalY +
                            deltaY
                    }
                    : node
            )
        );
    };

    /* --------------------------------
       DRAG END
    -------------------------------- */

    const handleMouseUp = () => {
        dragData.current = null;

        document.removeEventListener(
            "mousemove",
            handleMouseMove
        );

        document.removeEventListener(
            "mouseup",
            handleMouseUp
        );
    };

    /* --------------------------------
       KEYBOARD
    -------------------------------- */

    useEffect(() => {
        const handleKeyboard = (event) => {
            if (
                event.key === "Escape" &&
                editingNode
            ) {
                cancelEdit();
            }

            if (
                event.key === "Delete" &&
                !editingNode
            ) {
                deleteNode();
            }
        };

        window.addEventListener(
            "keydown",
            handleKeyboard
        );

        return () => {
            window.removeEventListener(
                "keydown",
                handleKeyboard
            );
        };
    });

    /* --------------------------------
       CONNECTIONS
    -------------------------------- */

    const renderConnections = () => {
        return nodes
            .filter(
                (node) =>
                    node.parentId !== null
            )
            .map((node) => {
                const parent = getNode(
                    node.parentId
                );

                if (!parent) {
                    return null;
                }

                return (
                    <line
                        key={`line-${node.id}`}
                        x1={parent.x}
                        y1={parent.y}
                        x2={node.x}
                        y2={node.y}
                        className="connection"
                    />
                );
            });
    };

    return (
        <div className="app">

            {/* HEADER */}

            <header className="header">

                <div className="logo-section">

                    <div className="logo">
                        M
                    </div>

                    <div>
                        <h1>
                            MindFlow
                        </h1>

                        <p>
                            Mind Mapping Application
                        </p>
                    </div>

                </div>

                <div className="header-buttons">

                    <button
                        className="reset-button"
                        onClick={resetMap}
                    >
                        Reset
                    </button>

                    <button
                        className="add-idea-button"
                        onClick={addNode}
                    >
                        + Add Idea
                    </button>

                </div>

            </header>

            {/* TOOLBAR */}

            <div className="toolbar">

                <div className="left-tools">

                    <button
                        onClick={addNode}
                        className="tool-button"
                    >
                        ＋ Add Node
                    </button>

                    <button
                        onClick={() => {
                            const node =
                                getNode(
                                    selectedNode
                                );

                            if (node) {
                                startEditing(
                                    node
                                );
                            }
                        }}
                        className="tool-button"
                    >
                        ✎ Edit
                    </button>

                    <button
                        onClick={deleteNode}
                        className="tool-button delete"
                    >
                        🗑 Delete
                    </button>

                </div>

                <div className="zoom-section">

                    <button
                        onClick={zoomOut}
                    >
                        −
                    </button>

                    <span>
                        {Math.round(
                            zoom * 100
                        )}
                        %
                    </span>

                    <button
                        onClick={zoomIn}
                    >
                        +
                    </button>

                    <button
                        className="reset-view"
                        onClick={resetZoom}
                    >
                        Reset View
                    </button>

                </div>

            </div>

            {/* WORKSPACE */}

            <main className="workspace">

                <div
                    className="canvas"
                    onClick={() =>
                        setSelectedNode(null)
                    }
                >

                    <div
                        className="map"
                        style={{
                            transform:
                                `scale(${zoom})`
                        }}
                    >

                        {/* CONNECTIONS */}

                        <svg
                            className="connections"
                            width="1600"
                            height="900"
                        >
                            {renderConnections()}
                        </svg>

                        {/* NODES */}

                        {nodes.map((node) => {

                            const selected =
                                selectedNode ===
                                node.id;

                            const editing =
                                editingNode ===
                                node.id;

                            return (
                                <div
                                    key={node.id}
                                    className={
                                        `node ${
                                            selected
                                                ? "selected"
                                                : ""
                                        }`
                                    }
                                    style={{
                                        left:
                                            node.x -
                                            NODE_WIDTH /
                                            2,

                                        top:
                                            node.y -
                                            NODE_HEIGHT /
                                            2,

                                        borderColor:
                                            node.color
                                    }}

                                    onClick={(event) => {
                                        event.stopPropagation();

                                        setSelectedNode(
                                            node.id
                                        );
                                    }}

                                    onMouseDown={(event) =>
                                        handleMouseDown(
                                            event,
                                            node
                                        )
                                    }

                                    onDoubleClick={(event) => {
                                        event.preventDefault();

                                        event.stopPropagation();

                                        startEditing(
                                            node
                                        );
                                    }}
                                >

                                    <div
                                        className="node-dot"
                                        style={{
                                            background:
                                                node.color
                                        }}
                                    />

                                    {editing ? (

                                        <input
                                            autoFocus
                                            value={editText}
                                            className="edit-input"

                                            onChange={(event) =>
                                                setEditText(
                                                    event.target.value
                                                )
                                            }

                                            onClick={(event) =>
                                                event.stopPropagation()
                                            }

                                            onMouseDown={(event) =>
                                                event.stopPropagation()
                                            }

                                            onKeyDown={(event) => {

                                                if (
                                                    event.key ===
                                                    "Enter"
                                                ) {
                                                    saveEdit();
                                                }

                                                if (
                                                    event.key ===
                                                    "Escape"
                                                ) {
                                                    cancelEdit();
                                                }
                                            }}

                                            onBlur={saveEdit}
                                        />

                                    ) : (

                                        <span className="node-title">
                                            {node.text}
                                        </span>

                                    )}

                                    {selected &&
                                        !editing && (
                                            <button
                                                className="small-add"
                                                onClick={(event) => {
                                                    event.stopPropagation();

                                                    setSelectedNode(
                                                        node.id
                                                    );

                                                    addNode();
                                                }}
                                            >
                                                +
                                            </button>
                                        )}

                                </div>
                            );
                        })}

                    </div>

                    {/* HELP MESSAGE */}

                    {nodes.length === 1 && (
                        <div className="empty-message">

                            <div className="empty-icon">
                                +
                            </div>

                            <h2>
                                Start building
                                your mind map
                            </h2>

                            <p>
                                Select the main node
                                and click
                                <strong>
                                    {" "}Add Node
                                </strong>
                                {" "}to create
                                your first idea.
                            </p>

                        </div>
                    )}

                </div>

            </main>

            {/* FOOTER */}

            <footer className="footer">

                <div>
                    <strong>
                        {nodes.length}
                    </strong>

                    {" "}

                    {nodes.length === 1
                        ? "node"
                        : "nodes"}
                </div>

                <div className="shortcuts">

                    <span>
                        <kbd>
                            Double Click
                        </kbd>
                        Edit Node
                    </span>

                    <span>
                        <kbd>
                            Delete
                        </kbd>
                        Remove
                    </span>

                    <span>
                        <kbd>
                            Drag
                        </kbd>
                        Move Node
                    </span>

                </div>

            </footer>

        </div>
    );
}

export default App;