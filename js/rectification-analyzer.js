
/**
 * RECTIFICATION ANALYZER - Forensic Edition (Strict)
 * Based on Case Studies: Conrad & Mohan
 * * CORE CHECKS:
 * 1. Name-Sound: Hoda Sign -> D3-J Agents (Lord/Occupant/Conj/Disp) -> D60 Link
 * 2. Ketu: Ketu (D60) or Dispositor -> D60 Lagna Link
 * 3. Sva-Arudha: D1 AL -> D60 Lagna Link (Sign/Lord)
 * 4. Pranapada: D9 PP -> Moon Relation
 * * PAST LIFE:
 * Uses D1 9th Lords, analyzed in D60 Chart.
 */

const RectificationAnalyzer = {
    
    // --- HELPER: GET ALL LORDS ---
    getSignLords: function(signIdx) {
        const primaryLordIdx = SIGN_LORDS[signIdx];
        const lords = [PLANET_LIST[primaryLordIdx]];
        if (signIdx === 7) lords.push("Ketu");   // Scorpio
        if (signIdx === 10) lords.push("Rahu");  // Aquarius
        return lords;
    },

    // --- HELPER: GET STRONGER LORD (For Arudha) ---
    getStrongerLord: function(signIdx, planetData) {
        let lords = [];
        if (signIdx === 7) lords = ["Mars", "Ketu"];      
        else if (signIdx === 10) lords = ["Saturn", "Rahu"]; 
        else return PLANET_LIST[SIGN_LORDS[signIdx]]; 

        const p1 = planetData.find(p => p.name === lords[0]);
        const p2 = planetData.find(p => p.name === lords[1]);
        if (!p1 || !p2) return lords[0];

        let s1 = 0, s2 = 0;
        // 1. Conjunctions
        const countConjunctions = (p) => planetData.filter(x => x.signIdx === p.signIdx && x.name !== p.name).length;
        s1 += countConjunctions(p1) * 10; 
        s2 += countConjunctions(p2) * 10;
        // 2. Exaltation
        if (typeof EXALT !== 'undefined') {
            if (EXALT[p1.name] === p1.signIdx + 1) s1 += 50;
            if (EXALT[p2.name] === p2.signIdx + 1) s2 += 50;
        }
        // 3. Own Sign
        if (typeof OWNED !== 'undefined') {
            if (OWNED[p1.name]?.includes(p1.signIdx + 1)) s1 += 20;
            if (OWNED[p2.name]?.includes(p2.signIdx + 1)) s2 += 20;
        }
        return (s1 >= s2) ? p1.name : p2.name;
    },

    /**
     * MAIN ANALYSIS FUNCTION
     */
    analyze: function(planetData, metadata) {
        const lagna = planetData.find(p => p.isLagna);
        const lagnaLordName = PLANET_LIST[SIGN_LORDS[lagna.d60Idx]]; 
        const lagnaLordP = planetData.find(p => p.name === lagnaLordName);

        const moon = planetData.find(p => p.name === "Moon");
        const ketu = planetData.find(p => p.name === "Ketu");
        
        let trace = [];
        const results = {
            isRectified: false,
            checks: [],
            totalPassed: 0,
            pastLife: [],
            trace: ""
        };

        const lSign = SIGNS[lagna.d60Idx];
        trace.push(`--- FORENSIC TRACE: D60 LAGNA [${lSign.toUpperCase()}] ---`);

        // ==========================================================
        // CHECK 1: NAME-SOUND PORTAL (Deep Trace)
        // Logic: Hoda -> D3-J (Occupants + Lord + Conjunctions + Dispositors)
        // ==========================================================
        let soundKey = metadata.forcedSound === "AUTO" ? app.getAutoSound(metadata.name) : metadata.forcedSound;
        const hodaSignIdx = HODA_CAKRA[soundKey] || 0; 
        const hodaSignName = SIGNS[hodaSignIdx];
        
        // 1. D3-J Occupants
        const d3jOccupants = planetData.filter(p => p.d3jIdx === hodaSignIdx && !p.isLagna).map(p => p.name);
        
        // 2. Hoda Lord in D3-J
        const hodaLordName = PLANET_LIST[SIGN_LORDS[hodaSignIdx]];
        const hodaLordP = planetData.find(p => p.name === hodaLordName);
        
        // 3. Conjunctions with Hoda Lord in D3-J (Mohan Case)
        const d3jConjunctions = planetData.filter(p => p.d3jIdx === hodaLordP.d3jIdx && p.name !== hodaLordName && !p.isLagna).map(p => p.name);
        
        // 4. Dispositor of Hoda Lord in D3-J (Conrad Case)
        const d3jDispositorIdx = hodaLordP.d3jIdx;
        const d3jDispositorName = PLANET_LIST[SIGN_LORDS[d3jDispositorIdx]];
        
        // Combine Agents
        let nameAgents = [...d3jOccupants, hodaLordName, ...d3jConjunctions];
        // Only add dispositor if direct lord fails or logic implies deeper search. Adding by default to be safe.
        if (!nameAgents.includes(d3jDispositorName)) nameAgents.push(d3jDispositorName);

        // Filter duplicates
        nameAgents = [...new Set(nameAgents)];

        let nameLinkFound = false;
        let nameReason = `Sound '${soundKey}' -> ${hodaSignName}. D3-J Agents: ${nameAgents.join(', ')}`;
        
        // 5. Check D60 Links
        for (let agent of nameAgents) {
            const agentP = planetData.find(p => p.name === agent);
            if (!agentP) continue;

            // Link A: To D60 Lagna (Aspect/Conjunction)
            if (agentP.d60Idx === lagna.d60Idx || VedicEngine.hasRashiDrishti(agentP.d60Idx, lagna.d60Idx)) {
                nameLinkFound = true;
                nameReason += `. PASS: ${agent} (in ${SIGNS[agentP.d60Idx]}) links to D60 Lagna.`;
                break;
            }
            
            // Link B: To D60 Lord
            if (lagnaLordP) {
                if (agentP.d60Idx === lagnaLordP.d60Idx || VedicEngine.hasRashiDrishti(agentP.d60Idx, lagnaLordP.d60Idx)) {
                    nameLinkFound = true;
                    nameReason += `. PASS: ${agent} links to D60 Lord (${lagnaLordName}).`;
                    break;
                }
            }
        }
        
        // Fallback: Hoda Sign Aspect
        if (!nameLinkFound) {
            if (hodaSignIdx === lagna.d60Idx || VedicEngine.hasRashiDrishti(hodaSignIdx, lagna.d60Idx)) {
                nameLinkFound = true;
                nameReason += `. PASS: Name Sign (${hodaSignName}) aspects Lagna.`;
            } else {
                nameReason += `. FAIL: No link found via Agents or Sign.`;
            }
        }

        trace.push(`[NAME] ${nameReason}`);
        results.checks.push({
            id: 'name', label: "Name-Sound (D3-J)",
            status: nameLinkFound ? "PASS" : "FAIL",
            description: nameReason,
            score: nameLinkFound ? 1 : 0
        });

        // ==========================================================
        // CHECK 2: KETU IDENTITY LINK
        // ==========================================================
        const ketuSignIdx = ketu.d60Idx;
        const ketuLords = this.getSignLords(ketuSignIdx);
        let hasKetuLink = false;
        let ketuReason = `Ketu in ${SIGNS[ketuSignIdx]}. `;

        if (VedicEngine.hasRashiDrishti(ketuSignIdx, lagna.d60Idx) || ketuSignIdx === lagna.d60Idx) {
            hasKetuLink = true;
            ketuReason += `Direct aspect from Ketu sign.`;
        } else {
            let lordLinks = [];
            ketuLords.forEach(lordName => {
                const lordP = planetData.find(p => p.name === lordName);
                if (lordP && (VedicEngine.hasRashiDrishti(lordP.d60Idx, lagna.d60Idx) || lordP.d60Idx === lagna.d60Idx)) {
                    hasKetuLink = true;
                    lordLinks.push(`${lordName} in ${SIGNS[lordP.d60Idx]}`);
                }
            });
            if (lordLinks.length > 0) ketuReason += `Linked via Ketu Lord: ${lordLinks.join(", ")}.`;
            else ketuReason += `No link found.`;
        }
        trace.push(`[KETU] ${ketuReason}`);
        results.checks.push({
            id: 'ketu', label: "Ketu-Dispositor Link",
            status: hasKetuLink ? "PASS" : "FAIL",
            description: ketuReason,
            score: hasKetuLink ? 1 : 0
        });

        // ==========================================================
        // CHECK 3: SVA-ARUDHA BRIDGE
        // ==========================================================
        let alIdx = metadata.forcedArudha !== "AUTO" ? parseInt(metadata.forcedArudha) : this.calculateAL(planetData);
        let alLinkFound = false;
        let alReason = `D1 AL is ${SIGNS[alIdx]}. `;

        if (VedicEngine.hasRashiDrishti(alIdx, lagna.d60Idx) || alIdx === lagna.d60Idx) {
            alLinkFound = true;
            alReason += `Direct aspect from AL sign.`;
        } else {
             const alLords = this.getSignLords(alIdx);
             let lordLinks = [];
             alLords.forEach(lordName => {
                const lordP = planetData.find(p => p.name === lordName);
                if (lordP && (VedicEngine.hasRashiDrishti(lordP.d60Idx, lagna.d60Idx) || lordP.d60Idx === lagna.d60Idx)) {
                    alLinkFound = true;
                    lordLinks.push(lordName);
                }
             });
             if(lordLinks.length > 0) alReason += `Linked via AL Lord: ${lordLinks.join(", ")}.`;
             else alReason += `No connection found.`;
        }
        trace.push(`[ARUDHA] ${alReason}`);
        results.checks.push({
            id: 'arudha', label: "Svā-Arūḍha Bridge",
            status: alLinkFound ? "PASS" : "FAIL",
            description: alReason,
            score: alLinkFound ? 1 : 0
        });

        // ==========================================================
        // CHECK 4: PRANAPADA SYNC
        // ==========================================================
        const ppD9Idx = VedicEngine.getDivisionalSign(metadata.ppLon, "D9");
        const distPP = (ppD9Idx - moon.d9Idx + 12) % 12; 
        const houseNum = distPP + 1;
        const isPPSync = [1, 5, 7, 9].includes(houseNum); 
        const ppReason = `Moon(D9): ${SIGNS[moon.d9Idx]}, PP(D9): ${SIGNS[ppD9Idx]}. Relation: ${houseNum}th.`;
        
        trace.push(`[PRANAPADA] ${ppReason}`);
        results.checks.push({
            id: 'pp', label: "Prāṇapada Sync",
            status: isPPSync ? "PASS" : "FAIL",
            description: ppReason,
            score: isPPSync ? 1 : 0
        });

        // ==========================================================
        // CONCLUSION & PAST LIFE (D1 9th Lord -> D60 Analysis)
        // ==========================================================
        results.totalPassed = results.checks.reduce((acc, c) => acc + c.score, 0);
        results.isRectified = results.totalPassed >= 3; 

        // 1. Identify 9th Lord(s) in D1 (Rashi Chart)
        // Find Lagna in D1 to count 9th
        const d1Lagna = planetData.find(p => p.isLagna);
        const d1NinthIdx = (d1Lagna.signIdx + 8) % 12;
        const d1NinthLords = this.getSignLords(d1NinthIdx); // Handles Sc/Aq

        d1NinthLords.forEach(lordName => {
            const planet = planetData.find(p => p.name === lordName);
            if (!planet) return;
            
            // Analyze THIS planet's position in D60
            const d60PosIdx = planet.d60Idx;
            const houseFromLagna = ((d60PosIdx - lagna.d60Idx + 12) % 12) + 1;
            
            // Location Logic (Fixed/Movable/Dual)
            const signNature = d60PosIdx % 3; 
            let loc = signNature === 1 ? "Local / Close to Birth" : (signNature === 2 ? "Neighboring Region" : "Distant / Foreign Land");
            if (lordName === "Ketu" && signNature === 1) loc += " (Poss. South America/Islands)"; // Specific note from text
            
            // Death Logic (House)
            let death = this.getDeathReason(houseFromLagna);
            
            results.pastLife.push({
                planet: lordName, 
                location: `${loc} (${SIGNS[d60PosIdx]})`,
                death: `${death} (${houseFromLagna}H in D60)`
            });
        });

        results.trace = trace.join('\n');
        return results;
    },

    /**
     * CALCULATE ARUDHA LAGNA (AL)
     */
    calculateAL: function(planetData) {
        const lagna = planetData.find(p => p.isLagna);
        const lordName = this.getStrongerLord(lagna.signIdx, planetData);
        const lordP = planetData.find(p => p.name === lordName);
        
        let dist = (lordP.signIdx - lagna.signIdx + 12) % 12;
        let alIdx = (lordP.signIdx + dist) % 12;

        const distFromLagna = (alIdx - lagna.signIdx + 12) % 12;
        if (distFromLagna === 0) alIdx = (alIdx + 9) % 12; 
        else if (distFromLagna === 6) alIdx = (alIdx + 9) % 12; 

        return alIdx;
    },

    getDeathReason: function(house) {
        const reasons = {
            1: "Identity / Health / Yama Yoga", 2: "Eating / Throat / Family", 3: "Skirmish / Short Travel",
            4: "Home / Heart / Vehicle", 5: "Stomach / Chanting / Children", 6: "Sickness / Disease / Struggle",
            7: "Travel / Partner / Away from Home", 8: "Sudden / Traumatic / Accident", 9: "Religious / Guru / Long Journey",
            10: "Work / Public Duty / Stress", 11: "Gain / Friends / Income Matters", 12: "Hospital / Sleep / Foreign Land"
        };
        return reasons[house] || "Natural";
    }
};
