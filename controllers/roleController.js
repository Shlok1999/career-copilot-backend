import Role from '../models/Role.js';

export const getRoles = async (req, res) => {
  try {
    let roles = await Role.find().sort({ name: 1 });
    
    const defaultRoles = [
      { name: 'AI Full Stack Developer', requiredSkills: ['React', 'Node.js', 'Python', 'LangChain', 'Vector Databases', 'Docker'] },
      { name: 'Machine Learning Engineer', requiredSkills: ['Python', 'PyTorch', 'TensorFlow', 'Scikit-Learn', 'SQL', 'MLOps'] },
      { name: 'Senior Java Developer', requiredSkills: ['Java', 'Spring Boot', 'Microservices', 'SQL', 'AWS', 'System Design'] },
      { name: 'Mobile App Developer', requiredSkills: ['React Native', 'Swift', 'Kotlin', 'Firebase', 'Redux'] },
      { name: 'Systems Engineer', requiredSkills: ['Linux', 'Bash Scripting', 'Networking', 'Docker', 'Kubernetes', 'CI/CD'] },
      { name: 'Frontend Developer', requiredSkills: ['HTML/CSS', 'JavaScript', 'React', 'TypeScript', 'TailwindCSS'] }
    ];

    for (const defaultRole of defaultRoles) {
      const existing = await Role.findOne({ name: defaultRole.name });
      if (!existing) {
        await Role.create(defaultRole);
      } else if (!existing.requiredSkills || existing.requiredSkills.length === 0) {
        existing.requiredSkills = defaultRole.requiredSkills;
        await existing.save();
      }
    }

    roles = await Role.find().sort({ name: 1 });
    
    res.status(200).json(roles);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching roles', error: error.message });
  }
};

export const createRole = async (req, res) => {
  try {
    const { name, requiredSkills } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: 'Role name is required' });
    }
    
    const existingRole = await Role.findOne({ name: { $regex: new RegExp(`^${name}$`, 'i') } });
    if (existingRole) {
      return res.status(200).json(existingRole);
    }
    
    const newRole = new Role({
      name,
      requiredSkills: requiredSkills || []
    });
    
    await newRole.save();
    res.status(201).json(newRole);
  } catch (error) {
    res.status(500).json({ message: 'Error creating role', error: error.message });
  }
};
