const OLLAMA_BASE_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const DEFAULT_MODEL = process.env.OLLAMA_MODEL || 'llama3.2';

export async function generateCompletion(prompt, options = {}) {
  const response = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: options.model || DEFAULT_MODEL,
      prompt,
      stream: false,
      options: {
        temperature: options.temperature || 0.7,
        num_predict: options.maxTokens || 1024
      }
    })
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Ollama error: ${error}`);
  }

  const data = await response.json();
  return data.response;
}

export async function checkOllamaHealth() {
  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`);
    return response.ok;
  } catch {
    return false;
  }
}

export async function breakdownTask(taskTitle, taskDescription) {
  const prompt = `You are a task management assistant. Break down the following task into smaller, actionable subtasks.

Task: ${taskTitle}
${taskDescription ? `Description: ${taskDescription}` : ''}

Provide 3-6 subtasks that would help complete this task. Each subtask should be specific and actionable.

Respond ONLY with a JSON array of objects with "title" and "description" fields. Example:
[
  {"title": "Subtask 1", "description": "Brief description"},
  {"title": "Subtask 2", "description": "Brief description"}
]

JSON response:`;

  const response = await generateCompletion(prompt, { temperature: 0.5 });

  try {
    const jsonMatch = response.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    throw new Error('No valid JSON array found');
  } catch (parseError) {
    console.error('Failed to parse AI response:', response);
    throw new Error('Failed to parse AI response as JSON');
  }
}

export async function suggestPriority(taskTitle, taskDescription, existingTasks) {
  const taskContext = existingTasks.length > 0
    ? `\nExisting tasks:\n${existingTasks.map(t => `- ${t.title} (${t.priority}, ${t.status}${t.dueDate ? ', due: ' + t.dueDate : ''})`).join('\n')}`
    : '';

  const prompt = `You are a task management assistant. Analyze the following task and suggest an appropriate priority level and due date.

Task: ${taskTitle}
${taskDescription ? `Description: ${taskDescription}` : ''}
${taskContext}

Consider:
- Task urgency and importance
- Existing workload
- Task complexity

Respond ONLY with a JSON object containing:
- priority: one of "LOW", "MEDIUM", "HIGH", or "URGENT"
- suggestedDueDate: ISO date string (or null if not applicable)
- reasoning: brief explanation

Example:
{"priority": "HIGH", "suggestedDueDate": "2024-12-20", "reasoning": "This is time-sensitive and important"}

JSON response:`;

  const response = await generateCompletion(prompt, { temperature: 0.3 });

  try {
    const jsonMatch = response.match(/\{[^{}]*("priority"|"suggestedDueDate"|"reasoning")[^{}]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    throw new Error('No valid JSON object found');
  } catch (parseError) {
    console.error('Failed to parse AI response:', response);
    throw new Error('Failed to parse AI response as JSON');
  }
}

export async function suggestCategory(taskTitle, taskDescription, existingCategories) {
  const categoryContext = existingCategories.length > 0
    ? `\nExisting categories: ${existingCategories.join(', ')}`
    : '';

  const prompt = `You are a task management assistant. Suggest an appropriate category for the following task.

Task: ${taskTitle}
${taskDescription ? `Description: ${taskDescription}` : ''}
${categoryContext}

If an existing category fits well, use it. Otherwise, suggest a new appropriate category.

Respond ONLY with a JSON object containing:
- category: the suggested category name (short, 1-3 words)
- isNew: boolean indicating if this is a new category
- reasoning: brief explanation

Example:
{"category": "Development", "isNew": false, "reasoning": "This is a coding-related task"}

JSON response:`;

  const response = await generateCompletion(prompt, { temperature: 0.3 });

  try {
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    throw new Error('No valid JSON object found');
  } catch (parseError) {
    console.error('Failed to parse AI response:', response);
    throw new Error('Failed to parse AI response as JSON');
  }
}
