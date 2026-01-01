export class InputManager {
    constructor() {
        this.liveKeys = {}; // Updates immediately via events
        this.pressTimes = {}; // Track when keys were pressed

        this.keys = {}; // Snapshot for current frame
        this.prevKeys = {}; // Snapshot from previous frame

        // Default mapping
        this.defaultMapping = {
            'ArrowUp': 'Up', 'KeyW': 'Up',
            'ArrowDown': 'Down', 'KeyS': 'Down',
            'ArrowLeft': 'Left', 'KeyA': 'Left',
            'ArrowRight': 'Right', 'KeyD': 'Right',
            'KeyQ': 'L',
            'Enter': 'A',
            'ShiftLeft': 'B', 'ShiftRight': 'B', 'Shift': 'B',
            'Backspace': 'Start',
            'KeyE': 'Switch'
        };

        this.mapping = { ...this.defaultMapping };
        this.loadConfig(); // Load saved config if exists

        window.addEventListener('keydown', (e) => {
            if (!this.liveKeys[e.code]) {
                this.pressTimes[e.code] = performance.now();
            }
            this.liveKeys[e.code] = true;
            this.liveKeys[e.key] = true; // Also track logical key
        });
        window.addEventListener('keyup', (e) => {
            this.liveKeys[e.code] = false;
            this.liveKeys[e.key] = false;
            delete this.pressTimes[e.code];
        });
    }

    update() {
        this.prevKeys = { ...this.keys };
        this.keys = { ...this.liveKeys };
    }

    isDown(action) {
        // check all keys mapped to this action
        for (const [code, mappedAction] of Object.entries(this.mapping)) {
            if (mappedAction === action && (this.keys[code] || this.keys[this.getCodeFromKey(code)])) return true;
        }
        return false;
    }

    isJustPressed(action) {
        for (const [code, mappedAction] of Object.entries(this.mapping)) {
            if (mappedAction === action) {
                // Check both raw code and processed key if needed, mostly code is enough
                if (this.keys[code] && !this.prevKeys[code]) return true;
            }
        }
        return false;
    }

    isJustReleased(action) {
        for (const [code, mappedAction] of Object.entries(this.mapping)) {
            if (mappedAction === action) {
                if (!this.liveKeys[code] && this.prevKeys[code]) return true;
            }
        }
        return false;
    }

    getHoldDuration(action) {
        const now = performance.now();
        for (const [code, mappedAction] of Object.entries(this.mapping)) {
            if (mappedAction === action && (this.liveKeys[code] || this.liveKeys[this.getCodeFromKey(code)])) {
                if (this.pressTimes[code]) {
                    return now - this.pressTimes[code];
                }
            }
        }
        return 0;
    }

    consumeAction(action) {
        for (const [code, mappedAction] of Object.entries(this.mapping)) {
            if (mappedAction === action) {
                this.keys[code] = false;
            }
        }
    }

    // --- Key Config Methods ---

    rebind(action, code) {
        // Remove existing bindings for this action (optional: allows multiple keys per action if we don't clear)
        // For simple config, let's clear old bindings for this action to avoid clutter?
        // Or maybe just add/overwrite specific key?
        // Let's go with: "One primary key per action" approach is hard with defaults like Arrows + WASD.
        // So we will just add/overwrite the mapping for the *specific code*.

        // Strategy: We want to allow binding a KEY to an ACTION.
        // If that key was bound to something else, overwrite it.
        this.mapping[code] = action;
        this.saveConfig();
        console.log(`[Input] Rebound ${code} to ${action}`);
    }

    resetToDefault() {
        this.mapping = { ...this.defaultMapping };
        this.saveConfig();
    }

    saveConfig() {
        localStorage.setItem('paperrpg_key_config', JSON.stringify(this.mapping));
    }

    loadConfig() {
        const saved = localStorage.getItem('paperrpg_key_config');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                // Merge with defaults or replace?
                // Replacing allows user to unbind defaults if they want (by not having them in saved)
                // But for safety, maybe we should ensure defaults exist?
                // For now, let's trust the saved object.
                this.mapping = parsed;
            } catch (e) {
                console.error("Failed to load key config", e);
            }
        }
    }

    /**
     * Helper to get action name for a given code (reverse lookup)
     * Note: Multiple keys might map to same action.
     */
    getActionForKey(code) {
        return this.mapping[code];
    }

    /**
     * Helper to get primary key name for an action (for display UI)
     * Returns the first found key code mapped to this action.
     */
    getKeyForAction(action) {
        // Prioritize common keys for display (e.g. KeyZ over generic)
        const priorities = ['Key', 'Arrow', 'Enter', 'Shift'];
        const codes = Object.entries(this.mapping)
            .filter(([_, act]) => act === action)
            .map(([code, _]) => code);

        if (codes.length === 0) return '---';

        // Sort by priority if needed, or just return first
        return codes[0].replace('Key', '');
    }

    // Helper for legacy support if needed
    getCodeFromKey(key) {
        return key;
    }
}
