(function () {
        function appendSensorAlarm(id, sketch, condition) {
            const state = stateMemory[id], mode = state.alarmMode || 'off';
            if (mode === 'off') return sketch;
            const alarm = mode === 'buzzer'
                ? `  if (${condition}) { tone(alarmPin, 1000); } else { noTone(alarmPin); }`
                : `  digitalWrite(alarmPin, (${condition}) ? HIGH : LOW);`;
            const loop = sketch.loop || '';
            const outputIndex = loop.lastIndexOf('  // === FINAL PRINTED OUTPUT (ADDITIVE) ===');
            const delayIndex = loop.lastIndexOf('  delay(');
            const finalAlarm = `  Serial.print("Final alarm state: "); Serial.println((${condition}) ? "ON" : "OFF");`;
            const insertIndex = outputIndex >= 0 ? outputIndex : delayIndex;
            const alarmLoop = insertIndex >= 0
                ? loop.slice(0, insertIndex) + alarm + '\n' +
                    (outputIndex >= 0 ? finalAlarm + '\n' : '') + loop.slice(insertIndex)
                : loop + (loop && !loop.endsWith('\n') ? '\n' : '') + alarm;
            return {
                ...sketch,
                global: `${sketch.global || ''}\nconst byte alarmPin = ${state.alarmPin};`,
                setup: `${sketch.setup || ''}\n  pinMode(alarmPin, OUTPUT);`,
                loop: alarmLoop
            };
        }
        function generateMq2Sketch() {
            const state = stateMemory.mq2, moduleVariant = state.variant === 'module';
            const hasDO = moduleVariant && state.useDO;
            const alarmMode = state.alarmMode || 'off';
            const global = [
                '// MQ-2 raw ADC values are uncalibrated and are not ppm.',
                `const byte mq2AnalogPin = ${state.analogPin};`,
                ...(hasDO ? [`const byte mq2DigitalPin = ${state.doPin};`] : []),
                `const int warningThreshold = ${state.warningThreshold};`,
                `const int dangerThreshold = ${state.dangerThreshold};`,
                `const unsigned long sampleIntervalMs = ${Math.max(50, Number(state.delay) || 500)};`,
                ...(alarmMode === 'off' ? [] : [`const byte alarmPin = ${state.alarmPin};`]),
                'unsigned long lastSampleMs = 0;'
            ].join('\n');
            const setup = [
                '  Serial.begin(9600);',
                ...(hasDO ? ['  pinMode(mq2DigitalPin, INPUT);'] : []),
                ...(alarmMode === 'off' ? [] : ['  pinMode(alarmPin, OUTPUT);'])
            ].join('\n');
            const loop = [
                '  const unsigned long now = millis();',
                '  if (now - lastSampleMs >= sampleIntervalMs) {',
                '    lastSampleMs = now;',
                '    const int gasRaw = analogRead(mq2AnalogPin);',
                '    const int gasValue = gasRaw;',
                '    Serial.print("MQ-2 raw ADC (not ppm): ");',
                '    Serial.println(gasRaw);',
                ...(hasDO ? ['    const bool digitalAlarm = digitalRead(mq2DigitalPin) == LOW;', '    const bool gasDigital = digitalAlarm;', '    Serial.print("DO threshold: ");', '    Serial.println(digitalAlarm ? "triggered" : "clear");'] : []),
                '    if (gasRaw >= dangerThreshold) {',
                '      Serial.println("DANGER");',
                '    } else if (gasRaw >= warningThreshold) {',
                '      Serial.println("WARNING");',
                '    } else {',
                '      Serial.println("SAFE");',
                '    }',
                ...(alarmMode === 'buzzer'
                    ? ['    if (gasRaw >= dangerThreshold) { tone(alarmPin, 1000); } else { noTone(alarmPin); }']
                    : alarmMode === 'led'
                        ? ['    digitalWrite(alarmPin, gasRaw >= dangerThreshold ? HIGH : LOW);']
                        : []),
                '    // === FINAL PRINTED OUTPUT (ADDITIVE) ===',
                '    Serial.print("Final gasValue: "); Serial.println(gasValue);',
                ...(hasDO ? ['    Serial.print("Final gasDigital: "); Serial.println(gasDigital ? "triggered (LOW)" : "clear (HIGH)");'] : []),
                ...(alarmMode === 'off' ? [] : ['    Serial.print("Final alarm state: "); Serial.println(gasValue >= dangerThreshold ? "ON" : "OFF");']),
                '  }'
            ].join('\n');
            const wiringNote = moduleVariant
                ? '// Module wiring: VCC->5V, GND->GND, AO->analog input' + (hasDO ? ', DO->digital input.' : '.')
                : `// Bare MQ-2 callout (top view; verify exact package orientation before wiring):\n` +
                    `// Top leads: H1 -> 5V; A1 -> 5V; B1 -> ${state.analogPin}.\n` +
                    `// Bottom leads: H2 -> GND; A2 -> 5V; B2 -> same ${state.analogPin}.\n` +
                    '// One 10kΩ load resistor connects the shared B node to GND.\n' +
                    '// H1 and H2 heater terminals are non-polarized; confirm all labels against the sensor datasheet.';
            return { global: `${wiringNote}\n${global}`, setup, loop };
        }

    window.appendSensorAlarm = appendSensorAlarm;
    window.generateMq2Sketch = generateMq2Sketch;
})();
